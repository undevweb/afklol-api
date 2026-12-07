import { Injectable } from '@nestjs/common';
import { AppManager } from '../../app/Manager/AppManager';
import { ItemRepository } from '../Database/Repository/ItemRepository';
import { LocaleEnum } from '../Enum/LocaleEnum';
import { localesToLoad, sortByName } from '../Function/championLocalizer';
import { localizeItem } from '../Function/itemLocalizer';
import { ItemInterface } from '../Interface/ItemInterface';

@Injectable()
export class ItemManager extends AppManager<ItemInterface> {
  constructor(protected repository: ItemRepository) {
    super();
  }

  /** Les objets de la Faille de l'invocateur, triés par nom dans la langue demandée. */
  async getCatalog(locale: LocaleEnum): Promise<ItemInterface[]> {
    const items = await this.repository.findAllLocalized(localesToLoad(locale));

    return sortByName(
      items.map((item) => localizeItem(item, locale)),
      locale,
    );
  }
}
