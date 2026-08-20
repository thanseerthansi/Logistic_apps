import { IsEnum, IsNotEmpty } from 'class-validator';
import { DriverStatus } from '@prisma/client';

export class UpdateDriverStatusDto {
  @IsEnum(DriverStatus, { message: 'Status must be ONLINE, OFFLINE, or ON_TRIP' })
  @IsNotEmpty()
  status: DriverStatus;
}
