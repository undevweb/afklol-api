import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { RolesEnum } from '../../Enum/RolesEnum';
import { RoleInterface } from '../../Interface/RoleInterface';

export class RolePostdto implements RoleInterface {
  @ApiProperty({ description: 'Libellé du rôle', enum: RolesEnum })
  @IsNotEmpty()
  @IsEnum(RolesEnum)
  label!: RolesEnum;
}
