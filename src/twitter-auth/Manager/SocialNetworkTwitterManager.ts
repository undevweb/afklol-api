import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RoleRepository } from '../../user/Database/Repository/RoleRepository';
import { UserRepository } from '../../user/Database/Repository/UserRepository';
import { AbstractSocialNetworkManager } from '../../user/Manager/AbstractSocialNetworkManager';
import { SocialAccountService } from '../../user/Service/SocialAccountService';
import { SocialProviderRegistryService } from '../../user/Service/SocialProviderRegistryService';
import { SocialNetworkTwitterRepository } from '../Database/Repository/SocialNetworkTwitterRepository';
import { SocialNetworkTwitterInterface } from '../Interface/SocialNetworkTwitterInterface';
import { TwitterApiService } from '../Service/TwitterApiService';

@Injectable()
export class SocialNetworkTwitterManager extends AbstractSocialNetworkManager<SocialNetworkTwitterInterface> {
  constructor(
    protected config: ConfigService,
    protected socialApiService: TwitterApiService,
    protected repository: SocialNetworkTwitterRepository,
    protected roleRepository: RoleRepository,
    protected userRepository: UserRepository,
    protected accounts: SocialAccountService,
    protected registry: SocialProviderRegistryService,
  ) {
    super(config, socialApiService, repository, roleRepository, userRepository, accounts, registry);
    this.provider = 'twitter';
  }

  socialNetworkToUser(social: SocialNetworkTwitterInterface) {
    return {
      displayName: 'user',
      email: social.email,
      avatar: social.avatar,
    };
  }
}
