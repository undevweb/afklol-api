import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { DEFAULT_LOCALE, LocaleEnum } from '../../Enum/LocaleEnum';

/** `?lang=` des routes publiques du catalogue ; absent = français, inconnu = 400. */
export class LangQueryDto {
  @ApiProperty({ description: 'Langue du contenu', required: false, enum: LocaleEnum, default: DEFAULT_LOCALE })
  @IsOptional()
  @IsEnum(LocaleEnum, { message: 'LANG_UNKNOWN' })
  lang?: LocaleEnum;
}
