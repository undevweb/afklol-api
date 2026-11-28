import { Injectable } from '@nestjs/common';
import { AppManager } from '../../app/Manager/AppManager';
import { ItemNotFoundException } from '../../app/Api/Exception/ItemNotFoundException';
import { ChampionRepository } from '../Database/Repository/ChampionRepository';
import { ChampionInterface } from '../Interface/ChampionInterface';

@Injectable()
export class ChampionManager extends AppManager<ChampionInterface> {
  constructor(protected repository: ChampionRepository) {
    super();
  }

  /** La liste du catalogue : juste de quoi dessiner la barre de choix, sans les fiches. */
  async getCatalog(): Promise<ChampionInterface[]> {
    return this.repository.find({
      select: { id: true, key: true, name: true, title: true, avatar: true, lanes: true, free: true },
      order: { name: 'ASC' },
    });
  }

  async getByKey(key: number): Promise<ChampionInterface> {
    const champion = await this.repository.findOneByKeyDetailed(key);

    if (!champion) {
      throw new ItemNotFoundException();
    }

    return champion;
  }

  /** Les champions avec leur profil, pour l'administration. */
  async getListDetailed(): Promise<ChampionInterface[]> {
    return this.repository.find({ relations: { info: true }, order: { name: 'ASC' } });
  }
}
