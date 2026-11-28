import { Inject, Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { VersionEntity } from '../Entity/VersionEntity';

@Injectable()
export class VersionRepository extends AbstractAppRepository<VersionEntity> {
  constructor(@Inject('VERSION_REPOSITORY') protected repository: Repository<VersionEntity>) {
    super();
  }

  /** La dernière version importée, ou null avant le premier import. */
  async findLatest(): Promise<VersionEntity | null> {
    const [latest] = await this.repository.find({ order: { createdAt: 'DESC' }, take: 1 });

    return latest ?? null;
  }
}
