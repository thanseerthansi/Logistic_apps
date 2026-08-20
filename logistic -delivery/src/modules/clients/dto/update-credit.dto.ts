import { IsNumber, IsOptional, Min } from 'class-validator';

export class UpdateCreditDto {
  @IsNumber()
  @Min(0)
  @IsOptional()
  creditLimit?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  creditBalance?: number;
}
