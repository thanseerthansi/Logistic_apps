export interface TripStop {
  id: string;
  tripId: string;
  shipmentId: string;
  stopType: 'PICKUP' | 'DROPOFF';
  sequenceNo: number;
  status: 'PENDING' | 'ARRIVED' | 'COMPLETED' | 'FAILED';
  shipmentOrder: {
    id: string;
    orderRefNumber: string;
    goodsDescription: string;
    weightKg: number;
    volumeM3: number;
    packageCount: number;
    packageType: string;
    requiresSignature: boolean;
    requiresOtp: boolean;
    otpCode?: string;
    status: string;
    pickupWarehouse?: {
      id: string;
      name: string;
      address: string;
      lat: number;
      lng: number;
      contactPerson: string;
      contactPhone: string;
    };
    dropoffAddress?: {
      id: string;
      label: string;
      address: string;
      lat: number;
      lng: number;
      contactPerson: string;
      contactPhone: string;
    };
  };
  proofOfDelivery?: {
    receiverName: string;
    signatureImage?: string;
    photoImages?: string[];
    notes?: string;
    capturedAt: string;
  };
}

export interface Trip {
  id: string;
  tripNumber: string;
  driverId: string;
  vehicleId: string;
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  plannedStart: string;
  actualStart?: string;
  vehicle: {
    plateNumber: string;
    type: string;
    capacityKg: number;
    capacityM3: number;
  };
  stops: TripStop[];
}
