import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { LocaleEnum } from '../../../champion/Enum/LocaleEnum';
import { CompositionRoleEnum } from '../../Enum/CompositionRoleEnum';
import { CompositionUpdateInterface } from '../../Interface/CompositionInterface';
import { CompositionTranslationInterface } from '../../Interface/CompositionTranslationInterface';

export class CompositionTranslationPutdto implements CompositionTranslationInterface {
  @ApiProperty({ enum: LocaleEnum })
  @IsEnum(LocaleEnum, { message: 'LANG_UNKNOWN' })
  locale!: LocaleEnum;

  @ApiProperty()
  @IsString()
  @IsNotEmpty({ message: 'NAME_REQUIRED' })
  @MaxLength(80)
  name!: string;

  @ApiProperty({ description: 'Plan de jeu' })
  @IsString()
  @IsNotEmpty({ message: 'PLAN_REQUIRED' })
  @MaxLength(1200)
  plan!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(6)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  strengths!: string[];

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(6)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  weaknesses!: string[];
}

export class CompositionPutdto implements CompositionUpdateInterface {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean({ message: 'PUBLISHED_MUST_BE_BOOLEAN' })
  published?: boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt({ message: 'ORDER_MUST_BE_INTEGER' })
  @Min(0)
  order?: number;

  @ApiProperty({
    description: 'Un champion (clé Riot) par poste',
    required: false,
    example: { top: 86, jungle: 64 },
    enum: CompositionRoleEnum,
  })
  @IsOptional()
  @IsObject({ message: 'COMPOSITION_PICKS_INVALID' })
  picks?: Partial<Record<CompositionRoleEnum, number>>;

  @ApiProperty({ required: false, type: [CompositionTranslationPutdto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CompositionTranslationPutdto)
  translations?: CompositionTranslationPutdto[];
}
