import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { VehicleType } from '@prisma/client';

export class CalculatePriceEstimateDto {
  @IsString()
  @IsOptional()
  clientId?: string;

  @IsEnum(VehicleType)
  @IsNotEmpty()
  vehicleType: VehicleType;

  @IsNumber()
  @Min(0.1, { message: 'Distance in KM must be greater than 0' })
  distanceKm: number;

  @IsNumber()
  @Min(0.1, { message: 'Weight in KG must be greater than 0' })
  weightKg: number;
}
