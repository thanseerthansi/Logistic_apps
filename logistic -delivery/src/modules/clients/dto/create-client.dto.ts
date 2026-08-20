import { IsEmail, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { BillingType, ClientStatus } from '@prisma/client';

export class CreateClientDto {
  @IsString()
  @IsNotEmpty()
  companyName: string;

  @IsString()
  @IsNotEmpty()
  contactPerson: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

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
