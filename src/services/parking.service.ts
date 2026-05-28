import { randomUUID } from 'node:crypto';
import { ParkingRepository } from '../repositories/parking.repository.js';
import { getSpotSizePriority } from '../domain/allocation.js';
import { VehicleType } from '../domain/types.js';
import { calculateParkingFee } from './fee.service.js';

export class ParkingService {
  constructor(private readonly repository: ParkingRepository) {}

  async checkInVehicle(vehicleNumber: string, vehicleType: VehicleType) {
    return this.repository.withTransaction(async (client) => {
      const existing = await this.repository.findActiveTicketByVehicle(client, vehicleNumber);
      if (existing) {
        throw new Error('Vehicle is already parked with an active ticket');
      }

      const allowedSizes = getSpotSizePriority(vehicleType);
      const spot = await this.repository.findAndLockAvailableSpot(client, allowedSizes);
      if (!spot) {
        throw new Error('No parking spot available for this vehicle type');
      }

      await this.repository.markSpotOccupied(client, spot.id);
      const ticketId = randomUUID();
      await this.repository.createTicket(client, ticketId, vehicleNumber, vehicleType, spot.id);

      return {
        ticketId,
        vehicleNumber,
        vehicleType,
        spotCode: spot.spot_code,
        floorNumber: spot.floor_number,
        entryTime: new Date().toISOString(),
      };
    });
  }

  async checkOutVehicle(vehicleNumber: string) {
    return this.repository.withTransaction(async (client) => {
      const ticket = await this.repository.findActiveTicketByVehicle(client, vehicleNumber);
      if (!ticket) {
        throw new Error('Active ticket not found for this vehicle');
      }

      const entry = new Date(ticket.entry_time);
      const now = new Date();
      const feeAmount = calculateParkingFee(entry, now, ticket.vehicle_type);

      await this.repository.completeTicket(client, ticket.id, feeAmount);
      await this.repository.markSpotAvailable(client, ticket.spot_id);

      return {
        ticketId: ticket.id,
        vehicleNumber: ticket.vehicle_number,
        vehicleType: ticket.vehicle_type,
        spotCode: ticket.spot_code,
        entryTime: ticket.entry_time,
        exitTime: now.toISOString(),
        feeAmount,
      };
    });
  }

  getAvailability() {
    return this.repository.getAvailabilityBySize();
  }
}
