import { Inject, Injectable } from '@nestjs/common';
import { In, Repository } from 'typeorm';
import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { escapeLike, LIKE_ESCAPE } from '../../../app/Function/escapeLike';
import { PaginatedResults } from '../../../app/Interface/PaginatedResults';
import { UserEntity } from '../Entity/UserEntity';

@Injectable()
export class UserRepository extends AbstractAppRepository<UserEntity> {
  constructor(@Inject('USER_REPOSITORY') protected repository: Repository<UserEntity>) {
    super();
  }

  async findByEmailVerificationToken(token: string): Promise<UserEntity | null> {
    // Sans jeton, `findOneBy({ x: undefined })` ne poserait aucune condition et renverrait le premier compte.
    if (!token) {
      return null;
    }

    return await this.repository.findOneBy({ emailVerificationToken: token });
  }

  /**
   * Les utilisateurs dont le pseudo, le nom affiché ou l'e-mail contient ce texte (sans tenir compte de la casse),
   * avec leurs rôles, par nom. Pour l'administration : retrouver quelqu'un par ce qu'on en sait.
   */
  async searchPaginated(search: string, page: number, rowsPerPage: number): Promise<PaginatedResults> {
    const pattern = `%${escapeLike(search.trim())}%`;
    const like = (column: string) => `${column} ILIKE :pattern ESCAPE '${LIKE_ESCAPE}'`;

    const [data, total] = await this.repository
      .createQueryBuilder('t')
      .leftJoin('t.roles', 'roles')
      .addSelect(['roles.id', 'roles.label'])
      .where(`(${like('t.username')} OR ${like('t.displayName')} OR ${like('t.email')})`, { pattern })
      .orderBy('t.displayName', 'ASC')
      .addOrderBy('t.id', 'ASC')
      .skip((page - 1) * rowsPerPage)
      .take(rowsPerPage)
      .getManyAndCount();

    return { data, total, currentPage: page };
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    return await this.repository
      .createQueryBuilder('user')
      .where('LOWER(user.email) = :email', { email: email.toLowerCase() })
      .getOne();
  }

  /**
   * Tous les comptes qui portent cette adresse (comparée sans la casse), avec leurs rôles et le fournisseur de chaque
   * compte lié : de quoi décider si un compte peut en recevoir un de plus.
   */
  async findAllByEmail(email: string): Promise<UserEntity[]> {
    const normalized = email.trim().toLowerCase();

    // Une adresse vide trouverait tous les comptes qui n'en ont pas.
    if (!normalized) {
      return [];
    }

    return await this.repository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.roles', 'role')
      .leftJoin('user.socialNetworks', 'sn')
      .addSelect(['sn.id', 'sn.provider'])
      .where('LOWER(TRIM(user.email)) = :email', { email: normalized })
      .orderBy('user.id', 'ASC')
      .getMany();
  }

  async findByPasswordResetToken(token: string): Promise<UserEntity | null> {
    // Sans jeton, `findOneBy({ x: undefined })` ne poserait aucune condition et renverrait le premier compte de la
    // table (ordre non garanti, en pratique souvent le plus ancien) : un appel sans jeton changeait alors le mot de
    // passe de ce compte, s'il avait une demande de réinitialisation en cours.
    if (!token) {
      return null;
    }

    return await this.repository.findOneBy({ passwordResetToken: token });
  }

  async findBySocialNetwork(provider: string, providerId: string): Promise<UserEntity | null> {
    return await this.repository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.roles', 'role')
      .leftJoinAndSelect('user.socialNetworks', 'sn')
      .where('sn.provider = :provider', { provider })
      .andWhere('LOWER(sn.providerId) = :providerId', { providerId: providerId.toLowerCase() })
      .getOne();
  }

  /** Le compte avec ses rôles (toujours chargés) et ses comptes liés. */
  async findWithSocialNetworks(id: string): Promise<UserEntity | null> {
    return await this.repository.findOne({ where: { id }, relations: { socialNetworks: true } });
  }

  /** Combien de comptes portent ce rôle (pour ne jamais retirer le dernier administrateur). */
  async countWithRole(label: string): Promise<number> {
    return await this.repository
      .createQueryBuilder('user')
      .innerJoin('user.roles', 'role')
      .where('role.label = :label', { label })
      .getCount();
  }

  /** Les comptes qui portent ce rôle, avec tous leurs rôles et leurs comptes liés, par nom. */
  async findWithRole(label: string): Promise<UserEntity[]> {
    const ids = await this.repository
      .createQueryBuilder('user')
      .select('user.id', 'id')
      .innerJoin('user.roles', 'role')
      .where('role.label = :label', { label })
      .getRawMany<{ id: string }>();

    if (ids.length === 0) {
      return [];
    }

    return await this.repository.find({
      where: { id: In(ids.map((row) => row.id)) },
      relations: { socialNetworks: true },
      order: { displayName: 'ASC' },
    });
  }

  async save(entity: UserEntity): Promise<UserEntity> {
    if (!entity.displayName) {
      throw new Error('USER_DISPLAY_NAME_REQUIRED');
    }

    // If it's an update of username we update the slug and displayname
    if (entity.id) {
      const user = await this.repository.findOneBy({ id: entity.id });
      if (user && entity.username && user?.username !== entity.username) {
        entity.displayName = entity.username;
        entity.username = this.normalizeUsername(entity.displayName, user.discriminator!);
        entity.slug = entity.username.toLowerCase().replace('#', '-');
      }
    } else {
      // uniquement pour les nouvelles entités
      entity.discriminator = Math.floor(1000 + Math.random() * 9000).toString();
      entity.username = this.normalizeUsername(entity.displayName, entity.discriminator);
      entity.slug = entity.username.toLowerCase().replace('#', '-');
    }

    return await this.repository.save(entity);
  }

  private normalizeUsername(displayName: string, discriminator: string): string {
    return (
      displayName
        .trim() // enlève les espaces début/fin
        .replace(/\s+/g, '') // supprime tous les espaces
        .toLowerCase() + // tout en minuscules
      '#' +
      discriminator
    ); // concatène le discriminant
  }
}
