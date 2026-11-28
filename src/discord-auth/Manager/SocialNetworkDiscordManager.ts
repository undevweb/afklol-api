import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RoleRepository } from '../../user/Database/Repository/RoleRepository';
import { UserRepository } from '../../user/Database/Repository/UserRepository';
import { AbstractSocialNetworkManager } from '../../user/Manager/AbstractSocialNetworkManager';
import { SocialAccountService } from '../../user/Service/SocialAccountService';
import { SocialProviderRegistryService } from '../../user/Service/SocialProviderRegistryService';
import { SocialNetworkDiscordRepository } from '../Database/Repository/SocialNetworkDiscordRepository';
import { SocialNetworkDiscordInterface } from '../Interface/SocialNetworkDiscordInterface';
import { DiscordApiService } from '../Service/DiscordApiService';

@Injectable()
export class SocialNetworkDiscordManager extends AbstractSocialNetworkManager<SocialNetworkDiscordInterface> {
  constructor(
    protected config: ConfigService,
    protected socialApiService: DiscordApiService,
    protected repository: SocialNetworkDiscordRepository,
    protected roleRepository: RoleRepository,
    protected userRepository: UserRepository,
    protected accounts: SocialAccountService,
    protected registry: SocialProviderRegistryService,
  ) {
    super(config, socialApiService, repository, roleRepository, userRepository, accounts, registry);
    this.provider = 'discord';
  }

  socialNetworkToUser(social: SocialNetworkDiscordInterface) {
    return {
      displayName: 'user',
      email: social.email,
      avatar: social.avatar,
    };
  }
}
