import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { ParamPagination } from '../../../app/Api/Dto/ParamPagination';

export class UserPagination extends ParamPagination {
  @ApiPropertyOptional({ description: 'Recherche partielle sur le username' })
  @IsOptional()
  @IsString()
  search?: string;
}
