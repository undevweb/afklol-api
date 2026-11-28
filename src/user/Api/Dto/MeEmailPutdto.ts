import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class MeEmailPutdto {
  @ApiProperty({ description: 'Nouvelle adresse e-mail du compte', required: true })
  @IsNotEmpty()
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({
    description: 'Mot de passe actuel, exigé si le compte a une connexion par mot de passe',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  currentPassword?: string;
}
