import { Inject, Injectable } from '@nestjs/common';
import { LessThan, Repository } from 'typeorm';
import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { RiotCacheEntity } from '../Entity/RiotCacheEntity';

@Injectable()
export class RiotCacheRepository extends AbstractAppRepository<RiotCacheEntity> {
  constructor(@Inject('RIOT_CACHE_REPOSITORY') protected repository: Repository<RiotCacheEntity>) {
    super();
  }

  /** Le contenu mis en cache, ou null s'il manque ou a expiré. */
  async findPayload(key: string, now: Date): Promise<unknown> {
    const row = await this.repository.findOneBy({ key });

    if (!row || (row.expiresAt && row.expiresAt <= now)) {
      return null;
    }

    return row.payload ?? null;
  }

  async upsertPayload(key: string, payload: unknown, expiresAt: Date | null): Promise<void> {
    await this.repository.upsert({ key, payload, expiresAt }, ['key']);
  }

  async deleteExpired(now: Date): Promise<void> {
    await this.repository.delete({ expiresAt: LessThan(now) });
  }
}
