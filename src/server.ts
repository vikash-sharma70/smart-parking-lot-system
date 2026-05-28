import Fastify from 'fastify';
import cors from '@fastify/cors';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { ParkingRepository } from './repositories/parking.repository.js';
import { ParkingService } from './services/parking.service.js';
import { registerParkingRoutes } from './routes/parking.routes.js';
import { AvailabilityGateway } from './realtime/availability.gateway.js';

async function buildServer() {
  const app = Fastify({ logger: false });
  await app.register(cors, { origin: true });

  const repository = new ParkingRepository();
  const parkingService = new ParkingService(repository);

  const availabilityGateway = new AvailabilityGateway(app.server);

  await registerParkingRoutes(app, parkingService, availabilityGateway);

  return { app };
}

async function start() {
  const { app } = await buildServer();

  app.listen({ port: env.PORT, host: '0.0.0.0' }, (error, address) => {
    if (error) {
      logger.error(error, 'Failed to start server');
      process.exit(1);
    }

    logger.info(`Server running at ${address}`);
    logger.info(`Parking lot: ${env.PARKING_LOT_NAME}`);
    logger.info('Availability websocket at /ws/availability');
  });
}

start();
