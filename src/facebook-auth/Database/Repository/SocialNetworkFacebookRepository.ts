import { Inject, Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AbstractSocialNetworkRepository } from '../../../user/Database/Repository/AbstractSocialNetworkRepository';
import { SocialNetworkFacebookEntity } from '../Entity/SocialNetworkFacebookEntity';

@Injectable()
export class SocialNetworkFacebookRepository extends AbstractSocialNetworkRepository<SocialNetworkFacebookEntity> {
  constructor(
    @Inject('SOCIAL_NETWORK_FACEBOOK_REPOSITORY') protected repository: Repository<SocialNetworkFacebookEntity>,
  ) {
    super();
  }
}
