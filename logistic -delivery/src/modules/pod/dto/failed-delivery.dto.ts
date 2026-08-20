import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class FailedDeliveryDto {
  @IsString()
  @IsNotEmpty()
  failureReason: string; // Reasons: receiver_not_available, goods_damaged, wrong_address, receiver_refused

  @IsString()
  @IsOptional()
  note?: string;
}
