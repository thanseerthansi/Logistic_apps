import { IsArray, IsDateString, IsNotEmpty, IsOptional, IsString, ArrayMinSize } from 'class-validator';

export class CreateTripDto {
  @IsString()
  @IsNotEmpty()
  driverId: string;

  @IsString()
  @IsNotEmpty()
  vehicleId: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'At least one shipment ID must be provided to create a trip' })
  @IsString({ each: true })
  shipmentIds: string[];

  @IsDateString()
  @IsOptional()
  plannedStart?: string;
}
