import { IsEmail, IsEnum, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { BillingType, ClientStatus } from '@prisma/client';

export class UpdateClientDto {
  @IsString()
  @IsOptional()
  companyName?: string;

  @IsString()
  @IsOptional()
  contactPerson?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @MinLength(6)
  @IsOptional()
  password?: string;

  @IsEnum(BillingType)
  @IsOptional()
  billingType?: BillingType;

  @IsNumber()
  @Min(0)
  @IsOptional()
  creditLimit?: number;

  @IsEnum(ClientStatus)
  @IsOptional()
  status?: ClientStatus;
}
