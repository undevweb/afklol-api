import { Inject, Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { SocialNetworkEntity } from '../Entity/SocialNetworkEntity';

@Injectable()
export class SocialNetworkRepository extends AbstractAppRepository<SocialNetworkEntity> {
  constructor(
    @Inject('SOCIAL_NETWORK_REPOSITORY')
    protected repository: Repository<SocialNetworkEntity>,
  ) {
    super();
  }

  async findOfUser(userId: string): Promise<SocialNetworkEntity[]> {
    // Sans identifiant, la recherche ne poserait aucune condition et renverrait les comptes liés de tout le monde.
    if (!userId) {
      return [];
    }

    return this.repository.find({ where: { userId } });
  }
}
