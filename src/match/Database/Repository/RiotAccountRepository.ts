import { Inject, Injectable } from '@nestjs/common';
import { LessThan, Repository } from 'typeorm';
import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { RiotAccountEntity } from '../Entity/RiotAccountEntity';

/** Échappe `%`, `_` et `\` : le préfixe tapé par le visiteur n'est jamais un motif. */
export const escapeLike = (value: string): string => value.replace(/[\\%_]/g, (char) => `\\${char}`);

@Injectable()
export class RiotAccountRepository extends AbstractAppRepository<RiotAccountEntity> {
  constructor(@Inject('RIOT_ACCOUNT_REPOSITORY') protected repository: Repository<RiotAccountEntity>) {
    super();
  }

  async findByPuuid(puuid: string): Promise<RiotAccountEntity | null> {
    return this.repository.findOneBy({ puuid });
  }

  /** Les tags déjà vus pour ce pseudo exact sur ce serveur, les plus récents d'abord. */
  async findTagsOfName(nameKey: string, platform: string, limit: number): Promise<string[]> {
    const rows = await this.repository.find({
      where: { nameKey, platform },
      order: { lastSeenAt: 'DESC' },
      take: limit,
    });

    return rows.map((row) => row.tagLine as string);
  }

  /** Les comptes dont le pseudo (et le tag, si donné) commence par ces lettres ; serveur facultatif. */
  async searchByPrefix(
    namePrefix: string,
    tagPrefix: string | null,
    platform: string | null,
    limit: number,
  ): Promise<RiotAccountEntity[]> {
    const query = this.repository
      .createQueryBuilder('account')
      .where(`account."nameKey" LIKE :name ESCAPE '\\'`, { name: `${escapeLike(namePrefix)}%` });

    if (tagPrefix) {
      query.andWhere(`lower(account."tagLine") LIKE :tag ESCAPE '\\'`, { tag: `${escapeLike(tagPrefix)}%` });
    }

    if (platform) {
      query.andWhere('account.platform = :platform', { platform });
    }

    return query.orderBy('account."lastSeenAt"', 'DESC').limit(limit).getMany();
  }

  /** Crée ou met à jour le compte (clé : puuid). Seuls les champs donnés sont réécrits. */
  async upsertAccount(values: Partial<RiotAccountEntity> & { puuid: string }): Promise<void> {
    await this.repository.upsert(values, ['puuid']);
  }

  async deleteSeenBefore(date: Date): Promise<void> {
    await this.repository.delete({ lastSeenAt: LessThan(date) });
  }
}
