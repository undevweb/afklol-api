import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, Matches } from 'class-validator';
import { LangQueryDto } from '../../../champion/Api/Dto/LangQueryDto';

/** `?lang=` et `?theme=noxus|yordle...` (filtre par région ou peuple) de la liste publique. */
export class CompositionQueryDto extends LangQueryDto {
  @ApiProperty({ description: 'Région ou peuple (`noxus`, `yordle`...)', required: false })
  @IsOptional()
  @Matches(/^[a-z][a-z-]{0,39}$/, { message: 'THEME_INVALID' })
  theme?: string;
}
