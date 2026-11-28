import { Inject, Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { SocialNetworkGoogleEntity } from '../Entity/SocialNetworkGoogleEntity';
import { AbstractSocialNetworkRepository } from '../../../user/Database/Repository/AbstractSocialNetworkRepository';

@Injectable()
export class SocialNetworkGoogleRepository extends AbstractSocialNetworkRepository<SocialNetworkGoogleEntity> {
  constructor(@Inject('SOCIAL_NETWORK_GOOGLE_REPOSITORY') protected repository: Repository<SocialNetworkGoogleEntity>) {
    super();
  }
}
