import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { VehicleType } from '@prisma/client';

export class UpdatePricingRuleDto {
  @IsString()
  @IsOptional()
  clientId?: string;

  @IsEnum(VehicleType)
  @IsOptional()
  vehicleType?: VehicleType;

  @IsNumber()
  @Min(0)
  @IsOptional()
  baseRate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  perKmRate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  perKgRate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  minCharge?: number;
}
