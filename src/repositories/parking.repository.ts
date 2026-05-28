import { PoolClient } from 'pg';
import { SpotSize, VehicleType } from '../domain/types.js';
import { pool } from '../db/pool.js';

export interface ParkingSpot {
  id: number;
  spot_code: string;
  size: SpotSize;
  floor_number: number;
}

export interface ParkingTicket {
  id: string;
  vehicle_number: string;
  vehicle_type: VehicleType;
  spot_id: number;
  spot_code: string;
  entry_time: string;
  exit_time: string | null;
  status: 'ACTIVE' | 'COMPLETED';
  fee_amount: string | null;
}

export class ParkingRepository {
  async withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async findAndLockAvailableSpot(client: PoolClient, allowedSizes: SpotSize[]): Promise<ParkingSpot | null> {
    const result = await client.query<ParkingSpot>(
      `SELECT ps.id, ps.spot_code, ps.size, pf.floor_number
       FROM parking_spot ps
       JOIN parking_floor pf ON pf.id = ps.floor_id
       WHERE ps.is_active = TRUE
         AND ps.is_occupied = FALSE
         AND ps.size = ANY($1::spot_size[])
       ORDER BY array_position($1::spot_size[], ps.size), pf.floor_number, ps.id
       FOR UPDATE SKIP LOCKED
       LIMIT 1`,
      [allowedSizes],
    );

    return result.rows[0] ?? null;
  }

  async markSpotOccupied(client: PoolClient, spotId: number): Promise<void> {
    await client.query('UPDATE parking_spot SET is_occupied = TRUE, updated_at = NOW() WHERE id = $1', [spotId]);
  }

  async markSpotAvailable(client: PoolClient, spotId: number): Promise<void> {
    await client.query('UPDATE parking_spot SET is_occupied = FALSE, updated_at = NOW() WHERE id = $1', [spotId]);
  }

  async createTicket(client: PoolClient, ticketId: string, vehicleNumber: string, vehicleType: VehicleType, spotId: number): Promise<void> {
    await client.query(
      `INSERT INTO parking_ticket (id, vehicle_number, vehicle_type, spot_id, entry_time, status)
       VALUES ($1, $2, $3, $4, NOW(), 'ACTIVE')`,
      [ticketId, vehicleNumber, vehicleType, spotId],
    );
  }

  async findActiveTicketByVehicle(client: PoolClient, vehicleNumber: string): Promise<ParkingTicket | null> {
    const result = await client.query<ParkingTicket>(
      `SELECT pt.id, pt.vehicle_number, pt.vehicle_type, pt.spot_id, ps.spot_code, pt.entry_time,
              pt.exit_time, pt.status, pt.fee_amount
       FROM parking_ticket pt
       JOIN parking_spot ps ON ps.id = pt.spot_id
       WHERE pt.vehicle_number = $1 AND pt.status = 'ACTIVE'
       FOR UPDATE`,
      [vehicleNumber],
    );
    return result.rows[0] ?? null;
  }

  async completeTicket(client: PoolClient, ticketId: string, feeAmount: number): Promise<void> {
    await client.query(
      `UPDATE parking_ticket
       SET status = 'COMPLETED', exit_time = NOW(), fee_amount = $2, updated_at = NOW()
       WHERE id = $1`,
      [ticketId, feeAmount],
    );
  }

  async getAvailabilityBySize() {
    const result = await pool.query<{ size: SpotSize; total: string; occupied: string; available: string }>(
      `SELECT size,
              COUNT(*) AS total,
              SUM(CASE WHEN is_occupied THEN 1 ELSE 0 END) AS occupied,
              SUM(CASE WHEN is_occupied THEN 0 ELSE 1 END) AS available
       FROM parking_spot
       WHERE is_active = TRUE
       GROUP BY size`,
    );
    return result.rows;
  }
}
