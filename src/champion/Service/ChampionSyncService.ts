import { Inject, Injectable } from '@nestjs/common';
import { DataSource, In, Not } from 'typeorm';
import { ChampionEntity } from '../Database/Entity/ChampionEntity';
import { ChampionInfoEntity } from '../Database/Entity/ChampionInfoEntity';
import { ChampionTranslationEntity } from '../Database/Entity/ChampionTranslationEntity';
import { ItemEntity } from '../Database/Entity/ItemEntity';
import { ItemTranslationEntity } from '../Database/Entity/ItemTranslationEntity';
import { ChromaEntity } from '../Database/Entity/ChromaEntity';
import { ChromaTranslationEntity } from '../Database/Entity/ChromaTranslationEntity';
import { SkinEntity } from '../Database/Entity/SkinEntity';
import { SkinTranslationEntity } from '../Database/Entity/SkinTranslationEntity';
import { SpellEntity } from '../Database/Entity/SpellEntity';
import { SpellTranslationEntity } from '../Database/Entity/SpellTranslationEntity';
import { ChampionRepository } from '../Database/Repository/ChampionRepository';
import { VersionEntity } from '../Database/Entity/VersionEntity';
import { VersionRepository } from '../Database/Repository/VersionRepository';
import { DATA_DRAGON_LANG, LOCALES, LocaleEnum } from '../Enum/LocaleEnum';
import {
  championFromRiot,
  championTranslationFromRiot,
  skinsFromRiot,
  spellsFromRiot,
} from '../Function/championMapper';
import { itemFromRiot, itemTranslationFromRiot, summonersRiftItems } from '../Function/itemMapper';
import { attackDamagePerLevelFromCommunityDragon } from '../Function/communityDragonMapper';
import { spellDamageFromCommunityDragon } from '../Function/spellDamageMapper';
import { SpellSlotEnum } from '../Enum/SpellSlotEnum';
import { championStatsFromRiot } from '../Function/championStatsMapper';
import { mergeTranslation } from '../Function/translationMerger';
import { affiliationFromUniverse, ddragonIdFromAvatar, ddragonIdFromSlug } from '../Function/universeMapper';
import { RiotApiService, RiotChampionData } from './RiotApiService';
import { CommunityDragonService } from './CommunityDragonService';
import { UniverseApiService } from './UniverseApiService';

const ACTIVE_SLOTS = [SpellSlotEnum.Q, SpellSlotEnum.W, SpellSlotEnum.E, SpellSlotEnum.R];

/** Importe le catalogue (champions, stats, objets) depuis Data Dragon et la rotation gratuite depuis l'API Riot. */
@Injectable()
export class ChampionSyncService {
  constructor(
    private readonly riot: RiotApiService,
    private readonly universe: UniverseApiService,
    private readonly communityDragon: CommunityDragonService,
    private readonly championRepository: ChampionRepository,
    private readonly versionRepository: VersionRepository,
    @Inject('DATA_SOURCE') private readonly dataSource: DataSource,
  ) {}

  /**
   * Importe le catalogue dans toutes les langues si Riot a publié une version que nous n'avons pas, ou s'il manque
   * des langues (champions ou objets) ou les stats de base pour la dernière version ; rend le nombre de champions
   * importés (0 si les champions étaient à jour). Rien n'est téléchargé quand tout est à jour.
   */
  async update(log: (message: string) => void = () => undefined): Promise<number> {
    const latest = await this.riot.fetchLatestVersion();
    const known = await this.versionRepository.findLatest();
    const version =
      known?.name === latest
        ? known
        : await this.versionRepository.save(
            this.versionRepository.createEntity({
              name: latest,
              locales: [],
              itemLocales: [],
              statsImported: false,
              communityDragonImported: false,
            }),
          );
    const missing = LOCALES.filter((locale) => !version.locales?.includes(locale));

    let imported = 0;
    let englishChampions: RiotChampionData[] | undefined;

    for (const locale of missing) {
      const champions = await this.riot.fetchChampions(latest, DATA_DRAGON_LANG[locale]);

      for (const data of champions) {
        await this.upsert(data, latest, locale);
      }

      // La langue n'est notée qu'une fois tous ses champions importés : un import interrompu reprend à cette langue.
      version.locales = [...(version.locales ?? []), locale];
      await this.versionRepository.save(version);
      imported = champions.length;

      if (locale === LocaleEnum.EN) {
        englishChampions = champions;
      }

      log(`${champions.length} champions importés en ${locale} (version ${latest}).`);
    }

    // Chaque import de champion réécrit ses stats : toutes les langues importées d'un coup = stats à jour.
    let english = englishChampions;
    const englishOf = async () => (english ??= await this.riot.fetchChampions(latest, DATA_DRAGON_LANG[LocaleEnum.EN]));

    let worked = missing.length > 0;

    if (!version.statsImported) {
      worked = true;

      if (missing.length === LOCALES.length) {
        log(`Stats de base importées avec les champions (version ${latest}).`);
      } else {
        log(`Stats de base de ${await this.updateStats(await englishOf())} champions importées (version ${latest}).`);
      }

      version.statsImported = true;
      await this.versionRepository.save(version);
    }

    if (!version.communityDragonImported) {
      worked = true;

      // Un échec isolé garde les valeurs de Data Dragon et laisse l'étape à refaire au prochain lancement.
      if (await this.importCommunityDragon(latest, await englishOf(), log)) {
        version.communityDragonImported = true;
        await this.versionRepository.save(version);
      }
    }

    const items = await this.updateItems(version, latest, log);

    if (!worked && items === 0) {
      log(`Déjà à jour (version ${latest}, langues : ${LOCALES.join(', ')}).`);
    }

    return imported;
  }

  /**
   * Complète ce que Data Dragon n'a pas avec les fichiers de CommunityDragon (source communautaire non officielle), un
   * fichier par champion, un à la fois : l'attaque par niveau (0 chez Data Dragon pour presque tous) et les dégâts des
   * sorts. Un échec garde les valeurs en base et se journalise ; rend `true` si aucun champion n'a échoué.
   */
  private async importCommunityDragon(
    version: string,
    champions: RiotChampionData[],
    log: (message: string) => void,
  ): Promise<boolean> {
    const championRepository = this.dataSource.getRepository(ChampionEntity);
    const spellRepository = this.dataSource.getRepository(SpellEntity);
    const rows = new Map(
      (await championRepository.find({ select: { id: true, key: true, stats: true } })).map((row) => [row.key, row]),
    );
    const reasons = new Map<string, number>();
    let failures = 0;
    let completed = 0;
    let spells = 0;
    let withDamage = 0;

    for (const data of champions) {
      const row = rows.get(Number(data.key));
      const apiName = data.id.toLowerCase();

      if (!row) {
        continue;
      }

      try {
        const file = await this.communityDragon.fetchCharacter(version, apiName);

        if (file === null) {
          throw new Error('fichier introuvable');
        }

        const perLevel = attackDamagePerLevelFromCommunityDragon(file, apiName);

        if (row.stats && row.stats.attackdamageperlevel === 0 && perLevel !== null && perLevel > 0) {
          await championRepository.update({ id: row.id }, { stats: { ...row.stats, attackdamageperlevel: perLevel } });
          completed++;
        }

        for (const [index, spell] of data.spells.slice(0, ACTIVE_SLOTS.length).entries()) {
          const result = spellDamageFromCommunityDragon(file, apiName, spell);

          await spellRepository.update({ championId: row.id, slot: ACTIVE_SLOTS[index] }, { damage: result.damage });
          spells++;
          withDamage += result.damage ? 1 : 0;
          result.reasons.forEach((reason) => reasons.set(reason, (reasons.get(reason) ?? 0) + 1));
        }
      } catch (error) {
        failures++;
        log(`CommunityDragon : ${data.id} gardé tel quel (${(error as Error).message}).`);
      }
    }

    log(
      `Attaque par niveau complétée pour ${completed} champions ; dégâts lus pour ${withDamage} sorts sur ${spells}.`,
    );

    for (const [reason, count] of [...reasons].sort((a, b) => b[1] - a[1]).slice(0, 15)) {
      log(`  écarté (${count}) : ${reason}`);
    }

    return failures === 0;
  }

  /** Réécrit les stats de base d'après les données Data Dragon (elles ne dépendent pas de la langue). */
  private async updateStats(champions: RiotChampionData[]): Promise<number> {
    const repository = this.dataSource.getRepository(ChampionEntity);

    for (const data of champions) {
      await repository.update({ key: Number(data.key) }, { stats: championStatsFromRiot(data) });
    }

    return champions.length;
  }

  /**
   * Importe les objets de la Faille de l'invocateur dans les langues qui manquent pour cette version (upsert par clé
   * Riot) et supprime ceux que Riot a retirés. Rend le nombre d'objets lus (0 si tout était à jour).
   */
  private async updateItems(version: VersionEntity, latest: string, log: (message: string) => void): Promise<number> {
    const missing = LOCALES.filter((locale) => !version.itemLocales?.includes(locale));

    if (missing.length === 0) {
      return 0;
    }

    // Les stats chiffrées se lisent dans la description anglaise : les données communes viennent toujours de l'anglais.
    const english = await this.riot.fetchItems(latest, DATA_DRAGON_LANG[LocaleEnum.EN]);
    const repository = this.dataSource.getRepository(ItemEntity);
    const keys = summonersRiftItems(english).map(([id]) => Number(id));

    for (const locale of missing) {
      const data = locale === LocaleEnum.EN ? english : await this.riot.fetchItems(latest, DATA_DRAGON_LANG[locale]);
      const existing = new Map(
        (await repository.find({ relations: { translations: true } })).map((item) => [item.key, item]),
      );
      const entities = summonersRiftItems(data).map(([id, item]) => {
        const entity = existing.get(Number(id)) ?? new ItemEntity();

        Object.assign(entity, itemFromRiot(id, english[id] ?? item, latest));
        entity.translations = mergeTranslation(
          entity.translations,
          itemTranslationFromRiot(item, locale),
          () => new ItemTranslationEntity(),
        );

        return entity;
      });

      await repository.save(entities, { chunk: 100 });
      version.itemLocales = [...(version.itemLocales ?? []), locale];
      await this.versionRepository.save(version);
      log(`${entities.length} objets importés en ${locale} (version ${latest}).`);
    }

    if (keys.length > 0) {
      await repository.delete({ key: Not(In(keys)) });
    }

    return keys.length;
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
