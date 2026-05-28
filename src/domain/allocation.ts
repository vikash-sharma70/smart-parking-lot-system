import { AllocationRule, VehicleType } from './types.js';

const allocationRules: AllocationRule[] = [
  { vehicleType: 'MOTORCYCLE', preferredSpotSizes: ['SMALL', 'MEDIUM', 'LARGE'] },
  { vehicleType: 'CAR', preferredSpotSizes: ['MEDIUM', 'LARGE'] },
  { vehicleType: 'BUS', preferredSpotSizes: ['LARGE'] },
];

export function getSpotSizePriority(vehicleType: VehicleType) {
  const rule = allocationRules.find((item) => item.vehicleType === vehicleType);
  if (!rule) throw new Error(`Unsupported vehicle type: ${vehicleType}`);
  return rule.preferredSpotSizes;
}
