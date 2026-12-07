import { Inject, Injectable } from '@nestjs/common';
import { In, Repository } from 'typeorm';
import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { LocaleEnum } from '../../Enum/LocaleEnum';
import { ItemEntity } from '../Entity/ItemEntity';

@Injectable()
export class ItemRepository extends AbstractAppRepository<ItemEntity> {
  constructor(@Inject('ITEM_REPOSITORY') protected repository: Repository<ItemEntity>) {
    super();
  }

  /** Tous les objets avec les textes des langues demandées. */
  async findAllLocalized(locales: LocaleEnum[]): Promise<ItemEntity[]> {
    return this.repository.find({
      relations: { translations: true },
      where: { translations: { locale: In(locales) } },
    });
  }
}
