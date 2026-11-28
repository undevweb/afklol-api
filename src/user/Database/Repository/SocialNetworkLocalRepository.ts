import { Inject, Injectable } from '@nestjs/common';
import { Raw, Repository } from 'typeorm';
import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { SocialNetworkLocalEntity } from '../Entity/SocialNetworkLocalEntity';
import { ItemNotFoundException } from '../../../app/Api/Exception/ItemNotFoundException';
import { SocialNetworkLocalInterface } from '../../Interface/SocialNetworkLocalInterface';

@Injectable()
export class SocialNetworkLocalRepository extends AbstractAppRepository<SocialNetworkLocalEntity> {
  constructor(
    @Inject('SOCIAL_NETWORK_LOCAL_REPOSITORY')
    protected repository: Repository<SocialNetworkLocalEntity>,
  ) {
    super();
  }

  async findByUserId(userId: string): Promise<SocialNetworkLocalEntity | null> {
    return await this.repository
      .createQueryBuilder('sn')
      .where('sn.provider = :provider', { provider: 'local' })
      .andWhere('sn.userId = :userId', { userId })
      .getOne();
  }

  /**
   * Coupe la connexion par mot de passe de ce compte : sans mot de passe enregistré, aucun mot de passe ne passe,
   * jusqu'à ce que le titulaire en définisse un nouveau (« mot de passe oublié »).
   */
  async clearPassword(userId: string): Promise<void> {
    // Sans identifiant, la requête ne poserait aucune condition et viderait le mot de passe de tout le monde.
    if (!userId) {
      return;
    }

    await this.repository
      .createQueryBuilder()
      .update()
      .set({ password: () => 'NULL' })
      .where('provider = :provider AND "userId" = :userId', { provider: 'local', userId })
      .execute();
  }

  async findUserByUsername(username: string): Promise<SocialNetworkLocalInterface | null> {
    return await this.repository
      .createQueryBuilder('sn')
      .leftJoinAndSelect('sn.user', 'user')
      .leftJoinAndSelect('user.roles', 'role')
      .where('sn.provider = :provider', { provider: 'local' })
      .andWhere('LOWER(sn.providerId) = :providerId', {
        providerId: username.toLowerCase(),
      })
      .getOne();
  }
}
