import { IsEnum, IsNotEmpty } from 'class-validator';
import { TripStatus } from '@prisma/client';

export class UpdateTripStatusDto {
  @IsEnum(TripStatus, { message: 'Status must be PLANNED, IN_PROGRESS, COMPLETED, or CANCELLED' })
  @IsNotEmpty()
  status: TripStatus;
}
