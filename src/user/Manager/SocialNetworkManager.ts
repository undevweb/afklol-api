import { Injectable } from '@nestjs/common';
import { SocialNetworkRepository } from '../Database/Repository/SocialNetworkRepository';

@Injectable()
export class SocialNetworkManager {
  constructor(protected repository: SocialNetworkRepository) {}

  /** Les comptes liés de ce joueur (local, invité, Google...). */
  findUserSocialNetworks(userId: string) {
    return this.repository.findOfUser(userId);
  }
}
