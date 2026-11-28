import { Inject, Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { SocialNetworkGuestEntity } from '../Entity/SocialNetworkGuestEntity';

@Injectable()
export class SocialNetworkGuestRepository extends AbstractAppRepository<SocialNetworkGuestEntity> {
  constructor(@Inject('SOCIAL_NETWORK_GUEST_REPOSITORY') protected repository: Repository<SocialNetworkGuestEntity>) {
    super();
  }
}
