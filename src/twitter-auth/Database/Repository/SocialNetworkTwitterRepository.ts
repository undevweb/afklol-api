import { Inject, Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AbstractSocialNetworkRepository } from '../../../user/Database/Repository/AbstractSocialNetworkRepository';
import { SocialNetworkTwitterEntity } from '../Entity/SocialNetworkTwitterEntity';

@Injectable()
export class SocialNetworkTwitterRepository extends AbstractSocialNetworkRepository<SocialNetworkTwitterEntity> {
  constructor(
    @Inject('SOCIAL_NETWORK_TWITTER_REPOSITORY') protected repository: Repository<SocialNetworkTwitterEntity>,
  ) {
    super();
  }
}
