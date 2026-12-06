import { Inject, Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { ChampionEntity } from '../Entity/ChampionEntity';

@Injectable()
export class ChampionRepository extends AbstractAppRepository<ChampionEntity> {
  constructor(@Inject('CHAMPION_REPOSITORY') protected repository: Repository<ChampionEntity>) {
    super();
  }

  /** La fiche complète d'un champion (profil, apparences, sorts) à partir de sa clé Riot. */
  async findOneByKeyDetailed(key: number): Promise<ChampionEntity | null> {
    return this.repository.findOne({
      where: { key },
      relations: { info: true, skins: { chromas: true }, spells: true },
      order: { skins: { num: 'ASC', chromas: { num: 'ASC' } } },
    });
  }
}
