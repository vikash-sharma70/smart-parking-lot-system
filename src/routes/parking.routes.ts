import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { ParkingService } from '../services/parking.service.js';
import { AvailabilityGateway } from '../realtime/availability.gateway.js';

const checkInSchema = z.object({
  vehicleNumber: z.string().min(3).max(32).transform((v) => v.toUpperCase()),
  vehicleType: z.enum(['MOTORCYCLE', 'CAR', 'BUS']),
});

const checkOutSchema = z.object({
  vehicleNumber: z.string().min(3).max(32).transform((v) => v.toUpperCase()),
});

export async function registerParkingRoutes(app: FastifyInstance, parkingService: ParkingService, availabilityGateway: AvailabilityGateway) {
  app.get('/health', async () => ({ ok: true }));

  app.get('/api/v1/availability', async () => {
    const data = await parkingService.getAvailability();
    return { data };
  });

  app.post('/api/v1/check-in', async (request, reply) => {
    try {
      const payload = checkInSchema.parse(request.body);
      const ticket = await parkingService.checkInVehicle(payload.vehicleNumber, payload.vehicleType);
      const availability = await parkingService.getAvailability();
      availabilityGateway.publish({ type: 'AVAILABILITY_UPDATED', data: availability });
      return reply.code(201).send({ data: ticket });
    } catch (error) {
      return reply.code(400).send({ error: error instanceof Error ? error.message : 'Bad request' });
    }
  });

  app.post('/api/v1/check-out', async (request, reply) => {
    try {
      const payload = checkOutSchema.parse(request.body);
      const invoice = await parkingService.checkOutVehicle(payload.vehicleNumber);
      const availability = await parkingService.getAvailability();
      availabilityGateway.publish({ type: 'AVAILABILITY_UPDATED', data: availability });
      return reply.code(200).send({ data: invoice });
    } catch (error) {
      return reply.code(400).send({ error: error instanceof Error ? error.message : 'Bad request' });
    }
  });
}
