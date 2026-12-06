import { Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ChampionEntity } from '../Database/Entity/ChampionEntity';
import { ChampionInfoEntity } from '../Database/Entity/ChampionInfoEntity';
import { ChromaEntity } from '../Database/Entity/ChromaEntity';
import { SkinEntity } from '../Database/Entity/SkinEntity';
import { SpellEntity } from '../Database/Entity/SpellEntity';
import { ChampionRepository } from '../Database/Repository/ChampionRepository';
import { VersionRepository } from '../Database/Repository/VersionRepository';
import { championFromRiot, skinsFromRiot, spellsFromRiot } from '../Function/championMapper';
import { RiotApiService, RiotChampionData } from './RiotApiService';

const LANG = 'fr_FR';

/** Importe le catalogue depuis Data Dragon et la rotation gratuite depuis l'API Riot (commande `champions`). */
@Injectable()
export class ChampionSyncService {
  constructor(
    private readonly riot: RiotApiService,
    private readonly championRepository: ChampionRepository,
    private readonly versionRepository: VersionRepository,
    @Inject('DATA_SOURCE') private readonly dataSource: DataSource,
  ) {}

  /** Importe tous les champions si Riot a publié une version que nous n'avons pas ; rend le nombre importé. */
  async update(log: (message: string) => void = () => undefined): Promise<number> {
    const latest = await this.riot.fetchLatestVersion();
    const known = await this.versionRepository.findLatest();

    if (known?.name === latest) {
      log(`Déjà à jour (version ${latest}).`);

      return 0;
    }

    const champions = await this.riot.fetchChampions(latest, LANG);

    for (const data of champions) {
      await this.upsert(data, latest);
    }

    // La version n'est notée qu'une fois tout importé : un import interrompu est repris au prochain passage.
    await this.versionRepository.save(this.versionRepository.createEntity({ name: latest }));
    log(`${champions.length} champions importés (version ${latest}).`);

    return champions.length;
  }

  /** Marque les champions de la rotation gratuite de la semaine ; rend leurs clés. */
  async updateFreeRotation(): Promise<number[]> {
    const keys = await this.riot.fetchFreeChampionKeys();
    const known = await this.dataSource.getRepository(ChampionEntity).countBy({});

    if (known === 0) {
      throw new Error("Aucun champion en base : lancer d'abord « champions update ».");
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.update(ChampionEntity, { free: true }, { free: false });

      for (const key of keys) {
        await manager.update(ChampionEntity, { key }, { free: true });
      }
    });

    return keys;
  }

  private async upsert(data: RiotChampionData, version: string): Promise<void> {
    const key = Number(data.key);
    const existing = await this.championRepository.findOneByKeyDetailed(key);
    const champion = Object.assign(existing ?? new ChampionEntity(), championFromRiot(data, version));

    champion.info = Object.assign(champion.info ?? new ChampionInfoEntity(), data.info);
    champion.skins = skinsFromRiot(data).map((skin) => {
      const entity = champion.skins?.find((current) => current.key === skin.key) ?? new SkinEntity();

      return Object.assign(entity, skin, {
        chromas: (skin.chromas ?? []).map((chroma) =>
          Object.assign(entity.chromas?.find((current) => current.key === chroma.key) ?? new ChromaEntity(), chroma),
        ),
      });
    });
    champion.spells = spellsFromRiot(data, version).map((spell) =>
      Object.assign(champion.spells?.find((current) => current.slot === spell.slot) ?? new SpellEntity(), spell),
    );

    await this.championRepository.save(champion);
  }
}
