import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, MinLength } from 'class-validator';
import { VehicleType } from '@prisma/client';

export class RegisterDriverDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsString()
  @IsNotEmpty()
  licenseNumber: string;

  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  password: string;

  @IsString()
  @IsOptional()
  licenseDoc?: string;

  @IsString()
  @IsOptional()
  idDoc?: string;

  // Optional Owner-Operator Vehicle Specs
  @IsString()
  @IsOptional()
  truckPlateNumber?: string;

  @IsEnum(VehicleType)
  @IsOptional()
  truckType?: VehicleType;

  @IsNumber()
  @IsOptional()
  truckCapacityKg?: number;

  @IsNumber()
  @IsOptional()
  truckCapacityM3?: number;
}
