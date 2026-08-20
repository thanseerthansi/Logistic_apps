import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { VehicleType, VehicleStatus, VehicleOwnership } from '@prisma/client';

export class CreateVehicleDto {
  @IsString()
  @IsNotEmpty()
  plateNumber: string;

  @IsEnum(VehicleType, { message: 'Vehicle type must be VAN, TRUCK, PICKUP, or TRAILER' })
  type: VehicleType;

  @IsNumber()
  @Min(1, { message: 'Capacity in KG must be greater than 0' })
  capacityKg: number;

  @IsNumber()
  @Min(0.1, { message: 'Capacity in m³ must be greater than 0' })
  capacityM3: number;

  @IsEnum(VehicleStatus)
  @IsOptional()
  status?: VehicleStatus;

  @IsEnum(VehicleOwnership)
  ownedBy: VehicleOwnership;

  @IsString()
  @IsOptional()
  assignedDriverId?: string;
}
