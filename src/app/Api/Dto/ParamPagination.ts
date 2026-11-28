import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsObject, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class ParamPagination {
  @ApiProperty({
    description: 'Page',
    required: false,
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  page?: number;

  @ApiProperty({
    description: 'Rows per page',
    required: false,
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  rowsPerPage?: number;

  @IsOptional()
  @IsString()
  sort?: string; // Exemple : "name,-price"

  @IsOptional()
  @IsObject()
  filters?: Record<string, string>; // Exemple : { category: "electronics", price: "100" }
}
