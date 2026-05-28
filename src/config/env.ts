import { config } from 'dotenv';
import { z } from 'zod';

config();

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1),
  PARKING_LOT_NAME: z.string().default('Smart Parking Lot'),
  MOTORCYCLE_RATE_PER_HOUR: z.coerce.number().positive().default(20),
  CAR_RATE_PER_HOUR: z.coerce.number().positive().default(50),
  BUS_RATE_PER_HOUR: z.coerce.number().positive().default(120),
});

export const env = envSchema.parse(process.env);
