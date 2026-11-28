import { IsArray, IsEnum } from 'class-validator';
import { RolesEnum } from '../../Enum/RolesEnum';

export class UserRolesPutdto {
  @IsArray()
  @IsEnum(RolesEnum, { each: true })
  roles!: RolesEnum[];
}
