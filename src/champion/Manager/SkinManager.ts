import { Injectable } from '@nestjs/common';
import { AppManager } from '../../app/Manager/AppManager';
import { ItemNotFoundException } from '../../app/Api/Exception/ItemNotFoundException';
import { SkinRepository } from '../Database/Repository/SkinRepository';
import { LocaleEnum } from '../Enum/LocaleEnum';
import { localesToLoad, localizeSkin } from '../Function/championLocalizer';
import { SkinInterface } from '../Interface/SkinInterface';

@Injectable()
export class SkinManager extends AppManager<SkinInterface> {
  constructor(protected repository: SkinRepository) {
    super();
  }

  /** Les apparences d'un champion avec leur nom (administration). */
  async getListOfChampionLocalized(championId: string, locale: LocaleEnum): Promise<SkinInterface[]> {
    const skins = await this.repository.findWithNames({ championId }, localesToLoad(locale));

    return skins.map((skin) => localizeSkin(skin, locale));
  }

  async getLocalized(id: string, locale: LocaleEnum): Promise<SkinInterface> {
    const [skin] = await this.repository.findWithNames({ id }, localesToLoad(locale));

    if (!skin) {
      throw new ItemNotFoundException();
    }

    return localizeSkin(skin, locale);
  }
}
