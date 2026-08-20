import { IsEmail, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { BillingType } from '@prisma/client';

export class RegisterClientDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  companyName?: string;

  @IsString()
  @IsOptional()
  contactPerson?: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  password: string;

  @IsEnum(BillingType, { message: 'Billing type must be PREPAID or CREDIT' })
  @IsOptional()
  billingType?: BillingType;

  @IsNumber()
  @Min(0)
  @IsOptional()
  creditLimit?: number;
}
