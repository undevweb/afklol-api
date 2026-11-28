import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RoleRepository } from '../../user/Database/Repository/RoleRepository';
import { UserRepository } from '../../user/Database/Repository/UserRepository';
import { AbstractSocialNetworkManager } from '../../user/Manager/AbstractSocialNetworkManager';
import { SocialAccountService } from '../../user/Service/SocialAccountService';
import { SocialProviderRegistryService } from '../../user/Service/SocialProviderRegistryService';
import { SocialNetworkFacebookRepository } from '../Database/Repository/SocialNetworkFacebookRepository';
import { SocialNetworkFacebookInterface } from '../Interface/SocialNetworkFacebookInterface';
import { FacebookApiService } from '../Service/FacebookApiService';

@Injectable()
export class SocialNetworkFacebookManager extends AbstractSocialNetworkManager<SocialNetworkFacebookInterface> {
  constructor(
    protected config: ConfigService,
    protected socialApiService: FacebookApiService,
    protected repository: SocialNetworkFacebookRepository,
    protected roleRepository: RoleRepository,
    protected userRepository: UserRepository,
    protected accounts: SocialAccountService,
    protected registry: SocialProviderRegistryService,
  ) {
    super(config, socialApiService, repository, roleRepository, userRepository, accounts, registry);
    this.provider = 'facebook';
  }

  socialNetworkToUser(social: SocialNetworkFacebookInterface) {
    return {
      displayName: 'user',
      email: social.email,
      avatar: undefined,
    };
  }
}
