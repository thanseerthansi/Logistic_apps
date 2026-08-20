import { IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateDriverDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsString()
  @IsNotEmpty()
  licenseNumber: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @IsOptional()
  licenseDoc?: string;

  @IsString()
  @IsOptional()
  idDoc?: string;
}
