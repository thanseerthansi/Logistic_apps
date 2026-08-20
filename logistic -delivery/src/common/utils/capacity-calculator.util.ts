export interface ShipmentCapacityItem {
  id: string;
  weightKg: number;
  volumeM3: number;
}

export interface VehicleCapacitySpec {
  capacityKg: number;
  capacityM3: number;
}

export class CapacityCalculator {
  static validateCapacity(
    vehicle: VehicleCapacitySpec,
    shipments: ShipmentCapacityItem[],
  ): { valid: boolean; totalWeight: number; totalVolume: number; reason?: string } {
    const totalWeight = shipments.reduce((sum, s) => sum + Number(s.weightKg), 0);
    const totalVolume = shipments.reduce((sum, s) => sum + Number(s.volumeM3), 0);

    if (totalWeight > vehicle.capacityKg) {
      return {
        valid: false,
        totalWeight,
        totalVolume,
        reason: `Exceeds vehicle weight capacity: Total ${totalWeight}kg > Limit ${vehicle.capacityKg}kg`,
      };
    }

    if (totalVolume > vehicle.capacityM3) {
      return {
        valid: false,
        totalWeight,
        totalVolume,
        reason: `Exceeds vehicle volume capacity: Total ${totalVolume}m³ > Limit ${vehicle.capacityM3}m³`,
      };
    }

    return {
      valid: true,
      totalWeight,
      totalVolume,
    };
  }
}
