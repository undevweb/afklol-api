import { Inject, Injectable } from '@nestjs/common';
import { In, Repository } from 'typeorm';
import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { LocaleEnum } from '../../../champion/Enum/LocaleEnum';
import { CompositionEntity } from '../Entity/CompositionEntity';

@Injectable()
export class CompositionRepository extends AbstractAppRepository<CompositionEntity> {
  constructor(@Inject('COMPOSITION_REPOSITORY') protected repository: Repository<CompositionEntity>) {
    super();
  }

  /** Les compositions (publiées seulement, ou toutes) avec leurs textes dans les langues demandées, dans l'ordre. */
  async findAllWithTexts(locales: LocaleEnum[], onlyPublished: boolean): Promise<CompositionEntity[]> {
    return this.repository.find({
      where: {
        ...(onlyPublished ? { published: true } : {}),
        translations: { locale: In(locales) },
      },
      relations: { translations: true },
      order: { order: 'ASC', slug: 'ASC' },
    });
  }

  /** Une composition avec tous ses textes (administration et mise à jour). */
  async findOneWithAllTexts(id: string): Promise<CompositionEntity | null> {
    return this.repository.findOne({ where: { id }, relations: { translations: true } });
  }

  async findOneBySlugWithAllTexts(slug: string): Promise<CompositionEntity | null> {
    return this.repository.findOne({ where: { slug }, relations: { translations: true } });
  }
}
