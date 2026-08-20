import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { VehicleType } from '@prisma/client';

export class CreatePricingRuleDto {
  @IsString()
  @IsOptional()
  clientId?: string; // Optional: null means default platform rate, string means client override rate

  @IsEnum(VehicleType, { message: 'Vehicle type must be VAN, TRUCK, PICKUP, or TRAILER' })
  vehicleType: VehicleType;

  @IsNumber()
  @Min(0)
  baseRate: number;

  @IsNumber()
  @Min(0)
  perKmRate: number;

  @IsNumber()
  @Min(0)
  perKgRate: number;

  @IsNumber()
  @Min(0)
  minCharge: number;
}
