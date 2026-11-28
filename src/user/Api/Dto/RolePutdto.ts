import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { RolesEnum } from '../../Enum/RolesEnum';
import { RoleInterface } from '../../Interface/RoleInterface';

export class RolePutdto implements RoleInterface {
  @ApiPropertyOptional({ description: 'Libellé du rôle', enum: RolesEnum })
  @IsOptional()
  @IsEnum(RolesEnum)
  label?: RolesEnum;
}
