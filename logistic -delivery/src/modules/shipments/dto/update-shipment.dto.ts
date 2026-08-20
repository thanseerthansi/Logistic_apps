import { PartialType } from '@nestjs/mapped-types';
import { CreateShipmentDto } from './create-shipment.dto';
import { IsNumber, IsOptional, Min } from 'class-validator';

export class UpdateShipmentDto extends PartialType(CreateShipmentDto) {
  @IsNumber()
  @Min(0)
  @IsOptional()
  estimatedPrice?: number;
}
