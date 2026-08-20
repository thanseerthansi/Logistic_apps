import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { VehicleType } from '@prisma/client';

export class CalculateQuoteDto {
  @IsNumber()
  pickupLat: number;

  @IsNumber()
  pickupLng: number;

  @IsNumber()
  dropoffLat: number;

  @IsNumber()
  dropoffLng: number;

  @IsNumber()
  @Min(1)
  weightKg: number;

  @IsEnum(VehicleType)
  @IsOptional()
  vehicleType?: VehicleType;

  @IsString()
  @IsOptional()
  clientId?: string;
}
