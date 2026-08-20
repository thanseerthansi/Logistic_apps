import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ShipmentStatus } from '@prisma/client';

export class UpdateShipmentStatusDto {
  @IsEnum(ShipmentStatus, { message: 'Invalid shipment status' })
  @IsNotEmpty()
  status: ShipmentStatus;

  @IsString()
  @IsOptional()
  note?: string;
}
