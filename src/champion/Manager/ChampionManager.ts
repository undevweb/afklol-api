import { Injectable } from '@nestjs/common';
import { AppManager } from '../../app/Manager/AppManager';
import { ItemNotFoundException } from '../../app/Api/Exception/ItemNotFoundException';
import { ChampionRepository } from '../Database/Repository/ChampionRepository';
import { LocaleEnum } from '../Enum/LocaleEnum';
import { localesToLoad, localizeChampion, sortByName } from '../Function/championLocalizer';
import { ChampionInterface } from '../Interface/ChampionInterface';

@Injectable()
export class ChampionManager extends AppManager<ChampionInterface> {
  constructor(protected repository: ChampionRepository) {
    super();
  }

  /** La liste du catalogue : juste de quoi dessiner la barre de choix, sans les fiches. */
  async getCatalog(locale: LocaleEnum): Promise<ChampionInterface[]> {
    const champions = await this.repository.findAllWithNames(localesToLoad(locale), {
      select: ['id', 'key', 'avatar', 'lanes', 'free'],
    });

    return sortByName(
      champions.map((champion) => localizeChampion(champion, locale)),
      locale,
    );
  }

  async getByKey(key: number, locale: LocaleEnum): Promise<ChampionInterface> {
    const champion = await this.repository.findOneByKeyLocalized(key, localesToLoad(locale));

    if (!champion) {
      throw new ItemNotFoundException();
    }

    return localizeChampion(champion, locale);
  }

  /** La fiche complète d'un champion par son identifiant interne (administration). */
  async getDetailedById(id: string, locale: LocaleEnum): Promise<ChampionInterface> {
    const champion = await this.repository.findOneByIdLocalized(id, localesToLoad(locale));

    if (!champion) {
      throw new ItemNotFoundException();
    }

    return localizeChampion(champion, locale);
  }

  /** Les champions avec leur profil, pour l'administration. */
  async getListDetailed(locale: LocaleEnum): Promise<ChampionInterface[]> {
    const champions = await this.repository.findAllWithNames(localesToLoad(locale), { withInfo: true });

    return sortByName(
      champions.map((champion) => localizeChampion(champion, locale)),
      locale,
    );
  }
}
