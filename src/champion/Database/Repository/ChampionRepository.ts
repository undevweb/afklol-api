import { Inject, Injectable } from '@nestjs/common';
import { In, Repository } from 'typeorm';
import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { LocaleEnum } from '../../Enum/LocaleEnum';
import { ChampionEntity } from '../Entity/ChampionEntity';
import { ChampionTranslationEntity } from '../Entity/ChampionTranslationEntity';
import { ChromaTranslationEntity } from '../Entity/ChromaTranslationEntity';
import { SkinTranslationEntity } from '../Entity/SkinTranslationEntity';
import { SpellTranslationEntity } from '../Entity/SpellTranslationEntity';

const STRUCTURE = { info: true, skins: { chromas: true }, spells: true } as const;

@Injectable()
export class ChampionRepository extends AbstractAppRepository<ChampionEntity> {
  constructor(@Inject('CHAMPION_REPOSITORY') protected repository: Repository<ChampionEntity>) {
    super();
  }

  /** La fiche complète d'un champion à partir de sa clé Riot, avec les textes de toutes les langues (import). */
  async findOneByKeyWithAllTranslations(key: number): Promise<ChampionEntity | null> {
    return this.repository.findOne({
      where: { key },
      relations: {
        translations: true,
        info: true,
        skins: { translations: true, chromas: { translations: true } },
        spells: { translations: true },
      },
      order: { skins: { num: 'ASC', chromas: { num: 'ASC' } } },
    });
  }

  /** La fiche complète d'un champion (profil, apparences, sorts) avec les textes des langues demandées. */
  async findOneByKeyLocalized(key: number, locales: LocaleEnum[]): Promise<ChampionEntity | null> {
    const champion = await this.repository.findOne({
      where: { key },
      relations: STRUCTURE,
      order: { skins: { num: 'ASC', chromas: { num: 'ASC' } } },
    });

    return champion ? this.withTranslations(champion, locales) : null;
  }

  /** La fiche complète à partir de l'identifiant interne (administration). */
  async findOneByIdLocalized(id: string, locales: LocaleEnum[]): Promise<ChampionEntity | null> {
    const champion = await this.repository.findOne({
      where: { id },
      relations: STRUCTURE,
      order: { skins: { num: 'ASC', chromas: { num: 'ASC' } } },
    });

    return champion ? this.withTranslations(champion, locales) : null;
  }

  /** Les champions (colonnes demandées) avec nom et titre dans les langues demandées, sans les textes longs. */
  async findAllWithNames(
    locales: LocaleEnum[],
    options: { select?: (keyof ChampionEntity)[]; withInfo?: boolean } = {},
  ): Promise<ChampionEntity[]> {
    const select = options.select ? Object.fromEntries(options.select.map((column) => [column, true])) : undefined;
    const champions = await this.repository.find({ select, relations: options.withInfo ? { info: true } : {} });
    const translations = await this.repository.manager.getRepository(ChampionTranslationEntity).find({
      select: { championId: true, locale: true, name: true, title: true },
      where: { locale: In(locales) },
    });

    for (const champion of champions) {
      champion.translations = translations.filter((translation) => translation.championId === champion.id);
    }

    return champions;
  }

  /** Les champions de ces clés Riot (clé, avatar, régions) avec leur nom dans les langues demandées. */
  async findByKeysWithNames(keys: number[], locales: LocaleEnum[]): Promise<ChampionEntity[]> {
    const champions = await this.repository.find({
      select: { id: true, key: true, avatar: true, regions: true, races: true },
      where: { key: In(keys) },
    });
    const translations = await this.repository.manager.getRepository(ChampionTranslationEntity).find({
      select: { championId: true, locale: true, name: true, title: true },
      where: { championId: In(champions.map((champion) => champion.id)), locale: In(locales) },
    });

    for (const champion of champions) {
      champion.translations = translations.filter((translation) => translation.championId === champion.id);
    }

    return champions;
  }

  /** Charge, par quatre requêtes à plat (sans produit cartésien), les textes du champion, de ses skins et sorts. */
  private async withTranslations(champion: ChampionEntity, locales: LocaleEnum[]): Promise<ChampionEntity> {
    const manager = this.repository.manager;
    const skins = champion.skins ?? [];
    const chromas = skins.flatMap((skin) => skin.chromas ?? []);
    const spells = champion.spells ?? [];
    const [own, skinTexts, chromaTexts, spellTexts] = await Promise.all([
      manager.find(ChampionTranslationEntity, { where: { championId: champion.id, locale: In(locales) } }),
      manager.find(SkinTranslationEntity, { where: { skinId: In(skins.map((skin) => skin.id)), locale: In(locales) } }),
      manager.find(ChromaTranslationEntity, {
        where: { chromaId: In(chromas.map((chroma) => chroma.id)), locale: In(locales) },
      }),
      manager.find(SpellTranslationEntity, {
        where: { spellId: In(spells.map((spell) => spell.id)), locale: In(locales) },
      }),
    ]);

    champion.translations = own;
    skins.forEach((skin) => (skin.translations = skinTexts.filter((text) => text.skinId === skin.id)));
    chromas.forEach((chroma) => (chroma.translations = chromaTexts.filter((text) => text.chromaId === chroma.id)));
    spells.forEach((spell) => (spell.translations = spellTexts.filter((text) => text.spellId === spell.id)));

    return champion;
  }
}
