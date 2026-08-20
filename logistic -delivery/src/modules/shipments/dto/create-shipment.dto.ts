import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { PackageType, ShipmentPriority, VehicleType } from '@prisma/client';

export class CreateShipmentDto {
  @IsString()
  @IsOptional()
  clientId?: string; // Set automatically from JWT for clients, required for Admins booking on behalf of client

  @IsString()
  @IsOptional()
  pickupWarehouseId?: string;

  @IsString()
  @IsOptional()
  dropoffAddressId?: string;

  // Custom Pickup Address Fields (Ad-hoc)
  @IsString()
  @IsOptional()
  customPickupAddress?: string;

  @IsString()
  @IsOptional()
  customPickupContactPerson?: string;

  @IsString()
  @IsOptional()
  customPickupContactPhone?: string;

  @IsNumber()
  @IsOptional()
  customPickupLat?: number;

  @IsNumber()
  @IsOptional()
  customPickupLng?: number;

  @IsBoolean()
  @IsOptional()
  savePickupAddress?: boolean;

  // Custom Dropoff Address Fields (Ad-hoc)
  @IsString()
  @IsOptional()
  customDropoffAddress?: string;

  @IsString()
  @IsOptional()
  customDropoffContactPerson?: string;

  @IsString()
  @IsOptional()
  customDropoffContactPhone?: string;

  @IsNumber()
  @IsOptional()
  customDropoffLat?: number;

  @IsNumber()
  @IsOptional()
  customDropoffLng?: number;

  @IsBoolean()
  @IsOptional()
  saveDropoffAddress?: boolean;

  @IsString()
  @IsNotEmpty()
  goodsDescription: string;

  @IsNumber()
  @Min(0.1, { message: 'Weight in KG must be greater than 0' })
  weightKg: number;

  @IsNumber()
  @Min(0.01, { message: 'Volume in m³ must be greater than 0' })
  volumeM3: number;

  @IsNumber()
  @Min(1)
  packageCount: number;

  @IsEnum(PackageType)
  packageType: PackageType;

  @IsEnum(VehicleType, { message: 'Vehicle type required for price estimate & capacity matching' })
  vehicleType: VehicleType;

  @IsDateString()
  requestedPickupDate: string;

  @IsString()
  @IsNotEmpty()
  requestedPickupWindow: string; // e.g., "09:00 - 12:00"

  @IsEnum(ShipmentPriority)
  @IsOptional()
  priority?: ShipmentPriority;

  @IsString()
  @IsOptional()
  specialInstructions?: string;

  @IsBoolean()
  @IsOptional()
  requiresSignature?: boolean;

  @IsBoolean()
  @IsOptional()
  requiresOtp?: boolean;
}
