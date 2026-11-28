import { IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { SocialNetworkDtoInterface } from '../../Interface/SocialNetworkDtoInterface';

export class SocialNetworkDto implements SocialNetworkDtoInterface {
  @ApiProperty({
    description: 'Code',
    required: true,
  })
  @IsNotEmpty()
  code!: string;

  @ApiProperty({
    description: 'Preuve PKCE (RFC 7636) : 43 à 128 caractères parmi A-Z a-z 0-9 - . _ ~',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9\-._~]{43,128}$/)
  codeVerifier?: string;
}
