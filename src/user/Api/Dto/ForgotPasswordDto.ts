import { IsEmail, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ForgotPasswordDto {
  @ApiProperty({
    description: 'Email du compte',
    required: true,
  })
  @IsNotEmpty()
  @IsEmail()
  email?: string;
}
