import { Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ChampionEntity } from '../Database/Entity/ChampionEntity';
import { ChampionInfoEntity } from '../Database/Entity/ChampionInfoEntity';
import { ChampionTranslationEntity } from '../Database/Entity/ChampionTranslationEntity';
import { ChromaEntity } from '../Database/Entity/ChromaEntity';
import { ChromaTranslationEntity } from '../Database/Entity/ChromaTranslationEntity';
import { SkinEntity } from '../Database/Entity/SkinEntity';
import { SkinTranslationEntity } from '../Database/Entity/SkinTranslationEntity';
import { SpellEntity } from '../Database/Entity/SpellEntity';
import { SpellTranslationEntity } from '../Database/Entity/SpellTranslationEntity';
import { ChampionRepository } from '../Database/Repository/ChampionRepository';
import { VersionRepository } from '../Database/Repository/VersionRepository';
import { DATA_DRAGON_LANG, LOCALES, LocaleEnum } from '../Enum/LocaleEnum';
import {
  championFromRiot,
  championTranslationFromRiot,
  skinsFromRiot,
  spellsFromRiot,
} from '../Function/championMapper';
import { mergeTranslation } from '../Function/translationMerger';
import { affiliationFromUniverse, ddragonIdFromAvatar, ddragonIdFromSlug } from '../Function/universeMapper';
import { RiotApiService, RiotChampionData } from './RiotApiService';
import { UniverseApiService } from './UniverseApiService';

/** Importe le catalogue depuis Data Dragon et la rotation gratuite depuis l'API Riot (commande `champions`). */
@Injectable()
export class ChampionSyncService {
  constructor(
    private readonly riot: RiotApiService,
    private readonly universe: UniverseApiService,
    private readonly championRepository: ChampionRepository,
    private readonly versionRepository: VersionRepository,
    @Inject('DATA_SOURCE') private readonly dataSource: DataSource,
  ) {}

  /**
   * Importe le catalogue dans toutes les langues si Riot a publié une version que nous n'avons pas, ou s'il manque
   * des langues pour la dernière version ; rend le nombre de champions importés (0 si tout était à jour).
   */
  async update(log: (message: string) => void = () => undefined): Promise<number> {
    const latest = await this.riot.fetchLatestVersion();
    const known = await this.versionRepository.findLatest();
    const version =
      known?.name === latest
        ? known
        : await this.versionRepository.save(this.versionRepository.createEntity({ name: latest, locales: [] }));
    const missing = LOCALES.filter((locale) => !version.locales?.includes(locale));

    if (missing.length === 0) {
      log(`Déjà à jour (version ${latest}, langues : ${LOCALES.join(', ')}).`);

      return 0;
    }

    let imported = 0;

    for (const locale of missing) {
      const champions = await this.riot.fetchChampions(latest, DATA_DRAGON_LANG[locale]);

      for (const data of champions) {
        await this.upsert(data, latest, locale);
      }

      // La langue n'est notée qu'une fois tous ses champions importés : un import interrompu reprend à cette langue.
      version.locales = [...(version.locales ?? []), locale];
      await this.versionRepository.save(version);
      imported = champions.length;
      log(`${champions.length} champions importés en ${locale} (version ${latest}).`);
    }

    return imported;
  }

  /**
   * Range régions, peuples et classes de chaque champion d'après la page Univers de Riot. Rejouable : réécrit ces trois
   * colonnes, rien d'autre. Rend le nombre de champions mis à jour ; une fiche sans champion en base est ignorée.
   */
  async updateUniverse(log: (message: string) => void = () => undefined): Promise<number> {
    const repository = this.dataSource.getRepository(ChampionEntity);
    const champions = await repository.find({ select: { id: true, key: true, avatar: true } });

    if (champions.length === 0) {
      throw new Error("Aucun champion en base : lancer d'abord « champions update ».");
    }

    const byDdragonId = new Map(champions.map((champion) => [ddragonIdFromAvatar(champion.avatar ?? ''), champion]));
    const seen = new Set<string>();

    for (const slug of await this.universe.fetchSlugs()) {
      const ddragonId = ddragonIdFromSlug(slug);
      const champion = byDdragonId.get(ddragonId);

      if (!champion) {
        log(`Fiche Univers sans champion en base, ignorée : ${slug}`);
        continue;
      }

      const affiliation = affiliationFromUniverse(await this.universe.fetchChampion(slug), ddragonId);

      await repository.update({ id: champion.id }, affiliation);
      seen.add(ddragonId);
    }

    const missing = [...byDdragonId.keys()].filter((id) => !seen.has(id));

    if (missing.length > 0) {
      log(`Champions absents de la page Univers (inchangés) : ${missing.join(', ')}`);
    }

    log(`${seen.size} champions : régions, peuples et classes à jour.`);

    return seen.size;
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

  /** Crée ou met à jour un champion et sa traduction `locale` (prix, lignes, vidéos et autres langues intacts). */
  private async upsert(data: RiotChampionData, version: string, locale: LocaleEnum): Promise<void> {
    const existing = await this.championRepository.findOneByKeyWithAllTranslations(Number(data.key));
    const champion = Object.assign(existing ?? new ChampionEntity(), championFromRiot(data, version));

    champion.translations = mergeTranslation(
      champion.translations,
      championTranslationFromRiot(data, locale),
      () => new ChampionTranslationEntity(),
    );
    champion.info = Object.assign(champion.info ?? new ChampionInfoEntity(), data.info);
    champion.skins = skinsFromRiot(data, locale).map((skin) => {
      const { translations, chromas, ...common } = skin;
      const entity = champion.skins?.find((current) => current.key === skin.key) ?? new SkinEntity();

      Object.assign(entity, common);
      entity.translations = mergeTranslation(entity.translations, translations![0], () => new SkinTranslationEntity());
      entity.chromas = (chromas ?? []).map((chromaData) => {
        const { translations: chromaTexts, ...chromaCommon } = chromaData;
        const chroma = entity.chromas?.find((current) => current.key === chromaData.key) ?? new ChromaEntity();

        Object.assign(chroma, chromaCommon);
        chroma.translations = mergeTranslation(
          chroma.translations,
          chromaTexts![0],
          () => new ChromaTranslationEntity(),
        );

        return chroma;
      });

      return entity;
    });
    champion.spells = spellsFromRiot(data, version, locale).map((spell) => {
      const { translations, ...common } = spell;
      const entity = champion.spells?.find((current) => current.slot === spell.slot) ?? new SpellEntity();

      Object.assign(entity, common);
      entity.translations = mergeTranslation(entity.translations, translations![0], () => new SpellTranslationEntity());

      return entity;
    });

    await this.championRepository.save(champion);
  }
}
