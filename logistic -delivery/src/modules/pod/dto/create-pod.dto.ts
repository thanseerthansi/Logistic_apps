import { IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreatePodDto {
  @IsString()
  @IsNotEmpty()
  tripStopId: string;

  @IsString()
  @IsNotEmpty()
  receiverName: string;

  @IsString()
  @IsOptional()
  receiverPhone?: string;

  @IsString()
  @IsOptional()
  signatureImage?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  photoImages?: string[];

  @IsString()
  @IsOptional()
  otpCode?: string;

  @IsBoolean()
  @IsOptional()
  otpVerified?: boolean;

  @IsString()
  @IsOptional()
  notes?: string;
}
