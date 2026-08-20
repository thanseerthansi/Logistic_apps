import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { UserType } from '@prisma/client';

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  identifier: string; // Email or Phone number

  @IsString()
  @IsNotEmpty()
  password: string;

  @IsEnum(UserType, { message: 'User type must be ADMIN, CLIENT, or DRIVER' })
  @IsNotEmpty()
  userType: UserType;
}
