import { env } from '../config/env.js';
import { VehicleType } from '../domain/types.js';

const rateByType: Record<VehicleType, number> = {
  MOTORCYCLE: env.MOTORCYCLE_RATE_PER_HOUR,
  CAR: env.CAR_RATE_PER_HOUR,
  BUS: env.BUS_RATE_PER_HOUR,
};

export function calculateParkingFee(entryTime: Date, exitTime: Date, vehicleType: VehicleType): number {
  const durationMs = exitTime.getTime() - entryTime.getTime();
  const durationHours = Math.max(1, Math.ceil(durationMs / (1000 * 60 * 60)));
  return Number((durationHours * rateByType[vehicleType]).toFixed(2));
}
