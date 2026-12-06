import { Inject, Injectable } from '@nestjs/common';
import { In, Repository } from 'typeorm';
import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { LocaleEnum } from '../../Enum/LocaleEnum';
import { SkinEntity } from '../Entity/SkinEntity';
import { SkinTranslationEntity } from '../Entity/SkinTranslationEntity';

@Injectable()
export class SkinRepository extends AbstractAppRepository<SkinEntity> {
  constructor(@Inject('SKIN_REPOSITORY') protected repository: Repository<SkinEntity>) {
    super();
  }

  /** Les apparences (sans variantes) avec leur nom dans les langues demandées. */
  async findWithNames(where: { championId?: string; id?: string }, locales: LocaleEnum[]): Promise<SkinEntity[]> {
    const skins = await this.repository.find({ where, order: { num: 'ASC' } });
    const names = await this.repository.manager.find(SkinTranslationEntity, {
      where: { skinId: In(skins.map((skin) => skin.id)), locale: In(locales) },
    });

    for (const skin of skins) {
      skin.translations = names.filter((name) => name.skinId === skin.id);
    }

    return skins;
  }
}
