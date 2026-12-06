import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

export const STATIC_LANGS = ['fr_FR', 'en_US', 'es_ES', 'it_IT', 'de_DE'];

export class StaticDataQueryDto {
  @ApiPropertyOptional({ enum: STATIC_LANGS, default: 'fr_FR' })
  @IsOptional()
  @IsIn(STATIC_LANGS)
  lang?: string;
}
