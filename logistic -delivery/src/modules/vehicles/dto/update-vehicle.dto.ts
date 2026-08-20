import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { VehicleType, VehicleStatus, VehicleOwnership } from '@prisma/client';

export class UpdateVehicleDto {
  @IsString()
  @IsOptional()
  plateNumber?: string;

  @IsEnum(VehicleType)
  @IsOptional()
  type?: VehicleType;

  @IsNumber()
  @Min(1)
  @IsOptional()
  capacityKg?: number;

  @IsNumber()
  @Min(0.1)
  @IsOptional()
  capacityM3?: number;

  @IsEnum(VehicleStatus)
  @IsOptional()
  status?: VehicleStatus;

  @IsEnum(VehicleOwnership)
  @IsOptional()
  ownedBy?: VehicleOwnership;

  @IsString()
  @IsOptional()
  assignedDriverId?: string;
}
