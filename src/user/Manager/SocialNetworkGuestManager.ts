import { Injectable } from '@nestjs/common';
import { SocialNetworkGuestRepository } from '../Database/Repository/SocialNetworkGuestRepository';
import { SocialNetworkGuestInterface } from '../Interface/SocialNetworkGuestInterface';
import { AppManager } from '../../app/Manager/AppManager';
import { RoleInterface } from '../Interface/RoleInterface';
import { RoleRepository } from '../Database/Repository/RoleRepository';
import { UserRepository } from '../Database/Repository/UserRepository';

@Injectable()
export class SocialNetworkGuestManager extends AppManager<SocialNetworkGuestInterface> {
  constructor(
    protected repository: SocialNetworkGuestRepository,
    protected roleRepository: RoleRepository,
    protected userRepository: UserRepository,
  ) {
    super();
  }

  async register() {
    // ROLE
    const role = await this.roleRepository.getGuestRole();
    const roles: RoleInterface[] = [];
    if (role) {
      roles.push(role);
    }

    // SAVE USER
    const userEntity = await this.userRepository.save({
      displayName: 'guest',
      roles,
    });

    // SOCIAL_NETWORK
    const entity = await this.repository.createEntity({
      providerId: 'guest',
      user: userEntity,
    });

    await this.repository.save(entity);
    return userEntity;
  }
}
