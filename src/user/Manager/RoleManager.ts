import { Injectable } from '@nestjs/common';
import { RoleRepository } from '../Database/Repository/RoleRepository';
import { RoleInterface } from '../Interface/RoleInterface';
import { AppManager } from '../../app/Manager/AppManager';
import { RolesEnum } from '../Enum/RolesEnum';

@Injectable()
export class RoleManager extends AppManager<RoleInterface> {
  constructor(protected repository: RoleRepository) {
    super();
  }

  findByLabel(label: RolesEnum) {
    return this.repository.findOneBy({ label });
  }
}
