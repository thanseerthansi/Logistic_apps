export interface Warehouse {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  contactPerson: string;
  contactPhone: string;
  operatingHours: string;
}

export interface DestinationAddress {
  id: string;
  label: string;
  address: string;
  lat: number;
  lng: number;
  contactPerson: string;
  contactPhone: string;
}

export interface ShipmentOrder {
  id: string;
  orderRefNumber: string;
  goodsDescription: string;
  weightKg: number;
  volumeM3: number;
  packageCount: number;
  packageType: string;
  vehicleType: string;
  requestedPickupDate: string;
  requestedPickupWindow: string;
  status: 'PENDING' | 'ASSIGNED' | 'ARRIVED_AT_PICKUP' | 'PICKED_UP' | 'OUT_FOR_DELIVERY' | 'ARRIVED_AT_DESTINATION' | 'DELIVERED' | 'FAILED_DELIVERY' | 'CANCELLED';
  priority: string;
  estimatedPrice: number;
  createdAt: string;
  pickupWarehouse: Warehouse;
  dropoffAddress: DestinationAddress;
  statusLogs?: Array<{
    id: string;
    status: string;
    note: string;
    timestamp: string;
  }>;
  tripStops?: Array<{
    proofOfDelivery?: {
      receiverName: string;
      signatureImage?: string;
      photoImages?: string[];
      notes?: string;
      capturedAt: string;
    };
  }>;
}

export interface PriceEstimateResult {
  distanceKm: number;
  estimatedPrice: number;
  minChargeApplied: boolean;
  breakdown: {
    baseRate: number;
    distanceCharge: number;
    weightCharge: number;
    subtotal: number;
    finalCharge: number;
  };
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  periodStart: string;
  periodEnd: string;
  subtotal: number;
  tax: number;
  total: number;
  status: 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  dueDate: string;
  paidAt?: string;
  createdAt: string;
  shipments?: ShipmentOrder[];
}
