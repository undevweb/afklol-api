import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RefreshTokenDto {
  @ApiProperty({
    description: 'refresh token',
    required: true,
  })
  @IsOptional() //to be ok if we are in cookie-httponly
  @IsString()
  refreshToken!: string;
}
