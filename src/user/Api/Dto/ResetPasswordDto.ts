import { IsByteLength, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PASSWORD_MAX_BYTES, PASSWORD_MIN_BYTES } from './SocialNetworkLocalRegisterDto';

export class ResetPasswordDto {
  @ApiProperty({
    description: 'Token reçu par email',
    required: true,
  })
  @IsNotEmpty()
  token?: string;

  @ApiProperty({
    description: 'Nouveau mot de passe',
    minLength: PASSWORD_MIN_BYTES,
    maxLength: PASSWORD_MAX_BYTES,
    required: true,
  })
  @IsNotEmpty()
  @IsByteLength(PASSWORD_MIN_BYTES, PASSWORD_MAX_BYTES, {
    message: `Le mot de passe doit faire entre ${PASSWORD_MIN_BYTES} et ${PASSWORD_MAX_BYTES} octets`,
  })
  password?: string;
}
