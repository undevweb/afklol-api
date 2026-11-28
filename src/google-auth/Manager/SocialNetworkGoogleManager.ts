import { Injectable } from '@nestjs/common';
import { SocialNetworkGoogleRepository } from '../Database/Repository/SocialNetworkGoogleRepository';
import { SocialNetworkGoogleInterface } from '../Interface/SocialNetworkGoogleInterface';
import { GoogleApiService } from '../Service/GoogleApiService';
import { AbstractSocialNetworkManager } from '../../user/Manager/AbstractSocialNetworkManager';
import { ConfigService } from '@nestjs/config';
import { RoleRepository } from '../../user/Database/Repository/RoleRepository';
import { UserRepository } from '../../user/Database/Repository/UserRepository';
import { SocialAccountService } from '../../user/Service/SocialAccountService';
import { SocialProviderRegistryService } from '../../user/Service/SocialProviderRegistryService';

@Injectable()
export class SocialNetworkGoogleManager extends AbstractSocialNetworkManager<SocialNetworkGoogleInterface> {
  constructor(
    protected config: ConfigService,
    protected socialApiService: GoogleApiService,
    protected repository: SocialNetworkGoogleRepository,
    protected roleRepository: RoleRepository,
    protected userRepository: UserRepository,
    protected accounts: SocialAccountService,
    protected registry: SocialProviderRegistryService,
  ) {
    super(config, socialApiService, repository, roleRepository, userRepository, accounts, registry);
    this.provider = 'google';
  }

  socialNetworkToUser(socialNetworkGoogle: SocialNetworkGoogleInterface) {
    return {
      displayName: 'user', //socialNetworkGoogle.username,
      email: socialNetworkGoogle.email,
      avatar: socialNetworkGoogle.avatar,
    };
  }
}
