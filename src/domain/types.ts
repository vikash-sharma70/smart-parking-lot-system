export type VehicleType = 'MOTORCYCLE' | 'CAR' | 'BUS';
export type SpotSize = 'SMALL' | 'MEDIUM' | 'LARGE';

export interface AllocationRule {
  vehicleType: VehicleType;
  preferredSpotSizes: SpotSize[];
}
