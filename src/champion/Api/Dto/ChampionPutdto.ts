import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { ChampionInterface } from '../../Interface/ChampionInterface';

export const LANES = ['top', 'jungle', 'mid', 'bottom', 'support'];

export class ChampionPutdto implements ChampionInterface {
  @ApiProperty({ description: 'Prix en points Riot (RP)', required: false })
  @IsOptional()
  @IsInt({ message: 'PRICE_RP_MUST_BE_INTEGER' })
  @Min(0, { message: 'PRICE_RP_MUST_BE_POSITIVE' })
  priceRP?: number;

  @ApiProperty({ description: 'Prix en essence bleue (PI)', required: false })
  @IsOptional()
  @IsInt({ message: 'PRICE_PI_MUST_BE_INTEGER' })
  @Min(0, { message: 'PRICE_PI_MUST_BE_POSITIVE' })
  pricePI?: number;

  @ApiProperty({ description: 'Lignes jouables', required: false, enum: LANES, isArray: true })
  @IsOptional()
  @IsArray({ message: 'LANES_MUST_BE_ARRAY' })
  @ArrayNotEmpty({ message: 'LANES_REQUIRED' })
  @IsIn(LANES, { each: true, message: 'LANE_UNKNOWN' })
  lanes?: string[];
}
