import { IsDateString, IsEnum, IsNotEmpty, IsOptional } from 'class-validator';
import { InvoiceStatus } from '@prisma/client';

export class UpdateInvoiceStatusDto {
  @IsEnum(InvoiceStatus, { message: 'Status must be DRAFT, SENT, PAID, OVERDUE, or CANCELLED' })
  @IsNotEmpty()
  status: InvoiceStatus;

  @IsDateString()
  @IsOptional()
  paidAt?: string;
}
