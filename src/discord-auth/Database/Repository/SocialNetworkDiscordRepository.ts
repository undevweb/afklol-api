import { Inject, Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AbstractSocialNetworkRepository } from '../../../user/Database/Repository/AbstractSocialNetworkRepository';
import { SocialNetworkDiscordEntity } from '../Entity/SocialNetworkDiscordEntity';

@Injectable()
export class SocialNetworkDiscordRepository extends AbstractSocialNetworkRepository<SocialNetworkDiscordEntity> {
  constructor(
    @Inject('SOCIAL_NETWORK_DISCORD_REPOSITORY') protected repository: Repository<SocialNetworkDiscordEntity>,
  ) {
    super();
  }
}
