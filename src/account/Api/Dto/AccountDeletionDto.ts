import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class AccountDeletionDto {
  @ApiProperty({
    description: 'Mot de passe du compte, exigé quand le compte en a un (confirme que c’est bien son titulaire)',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  password?: string;
}
