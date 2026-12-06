import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { PlatformEnum } from '../../Enum/PlatformEnum';

export class PlayerSuggestionQueryDto {
  @ApiProperty({ example: 'Pseu', description: 'Début du pseudo, ou « Pseudo#T » pour filtrer aussi le tag' })
  @IsString()
  @MinLength(2)
  @MaxLength(22)
  q!: string;

  @ApiPropertyOptional({ enum: PlatformEnum, description: 'Limite aux comptes de ce serveur' })
  @IsOptional()
  @IsEnum(PlatformEnum)
  platform?: PlatformEnum;
}
