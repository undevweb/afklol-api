import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, IsUrl, Min } from 'class-validator';
import { SkinInterface } from '../../Interface/SkinInterface';

export class SkinPutdto implements SkinInterface {
  @ApiProperty({ description: 'Prix en points Riot (RP)', required: false })
  @IsOptional()
  @IsInt({ message: 'PRICE_MUST_BE_INTEGER' })
  @Min(0, { message: 'PRICE_MUST_BE_POSITIVE' })
  price?: number;

  @ApiProperty({ description: 'Adresse de la vidéo de présentation', required: false })
  @IsOptional()
  @IsString({ message: 'VIDEO_MUST_BE_STRING' })
  @IsUrl({ protocols: ['https'], require_protocol: true }, { message: 'VIDEO_MUST_BE_HTTPS_URL' })
  video?: string;
}
