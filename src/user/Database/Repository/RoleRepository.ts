import { Inject, Injectable } from '@nestjs/common';
import { In, Repository } from 'typeorm';
import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { RoleEntity } from '../Entity/RoleEntity';
import { RoleInterface } from '../../Interface/RoleInterface';
import { RolesEnum } from '../../Enum/RolesEnum';

@Injectable()
export class RoleRepository extends AbstractAppRepository<RoleEntity> {
  constructor(@Inject('ROLE_REPOSITORY') protected repository: Repository<RoleEntity>) {
    super();
  }

  async getDefaultRole(): Promise<RoleInterface | null> {
    return await this.repository.findOne({
      where: { label: RolesEnum.MEMBER },
    });
  }

  async getGuestRole(): Promise<RoleInterface | null> {
    return await this.repository.findOne({
      where: { label: RolesEnum.GUEST },
    });
  }

  async findByLabels(labels: RolesEnum[]): Promise<RoleEntity[]> {
    return await this.repository.find({
      where: { label: In(labels) },
    });
  }
}
