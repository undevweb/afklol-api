import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { PlatformEnum } from '../../Enum/PlatformEnum';

export class MatchHistoryQueryDto {
  @ApiProperty({ example: 'Pseudo#EUW', description: 'Riot ID : nom de jeu, « # », tag' })
  @IsString()
  @MaxLength(40)
  riotId!: string;

  @ApiProperty({ enum: PlatformEnum })
  @IsEnum(PlatformEnum)
  platform!: PlatformEnum;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(900)
  start?: number;

  @ApiPropertyOptional({ default: 10, maximum: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  count?: number;
}
