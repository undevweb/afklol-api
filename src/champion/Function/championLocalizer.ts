import { DEFAULT_LOCALE, LocaleEnum } from '../Enum/LocaleEnum';
import { ChampionInterface } from '../Interface/ChampionInterface';
import { ChromaInterface } from '../Interface/ChromaInterface';
import { SkinInterface } from '../Interface/SkinInterface';
import { SpellInterface } from '../Interface/SpellInterface';

/** La langue demandée, sinon le français (le catalogue d'origine), sinon rien : jamais un texte d'une autre langue. */
export function pickTranslation<T extends { locale?: LocaleEnum }>(
  translations: T[] | undefined,
  locale: LocaleEnum,
): T | undefined {
  return (
    translations?.find((item) => item.locale === locale) ?? translations?.find((item) => item.locale === DEFAULT_LOCALE)
  );
}

/** Les langues à charger pour rendre `locale` (avec le français en secours). */
export function localesToLoad(locale: LocaleEnum): LocaleEnum[] {
  return locale === DEFAULT_LOCALE ? [DEFAULT_LOCALE] : [locale, DEFAULT_LOCALE];
}

export function localizeChroma(chroma: ChromaInterface, locale: LocaleEnum): ChromaInterface {
  const { translations, ...rest } = chroma;

  return { ...rest, name: pickTranslation(translations, locale)?.name };
}

export function localizeSkin(skin: SkinInterface, locale: LocaleEnum): SkinInterface {
  const { translations, chromas, ...rest } = skin;
  const localized: SkinInterface = { ...rest, name: pickTranslation(translations, locale)?.name };

  if (chromas) {
    localized.chromas = chromas.map((chroma) => localizeChroma(chroma, locale));
  }

  return localized;
}

export function localizeSpell(spell: SpellInterface, locale: LocaleEnum): SpellInterface {
  const { translations, ...rest } = spell;
  const translation = pickTranslation(translations, locale);

  return { ...rest, name: translation?.name, description: translation?.description };
}

/**
 * Aplatit les traductions d'un champion (et de ses apparences, variantes et sorts) dans la langue demandée : la
 * réponse garde la forme d'avant le multilingue (`name`, `title`, `blurb`, `lore`, `allyTips`, `enemyTips`...).
 */
export function localizeChampion(champion: ChampionInterface, locale: LocaleEnum): ChampionInterface {
  const { translations, skins, spells, ...rest } = champion;
  const translation = pickTranslation(translations, locale);
  const localized: ChampionInterface = {
    ...rest,
    name: translation?.name,
    title: translation?.title,
  };

  // La fiche complète porte aussi les textes longs ; le catalogue (sans `blurb`) reste léger.
  if (translation?.blurb !== undefined) {
    localized.blurb = translation.blurb;
    localized.lore = translation.lore;
    localized.allyTips = translation.allyTips ?? [];
    localized.enemyTips = translation.enemyTips ?? [];
  }

  if (skins) {
    localized.skins = skins.map((skin) => localizeSkin(skin, locale));
  }

  if (spells) {
    localized.spells = spells.map((spell) => localizeSpell(spell, locale));
  }

  return localized;
}

/** Trie des éléments localisés par nom, selon les règles de la langue (accents, ß, ñ...). */
export function sortByName<T extends { name?: string }>(items: T[], locale: LocaleEnum): T[] {
  return [...items].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', locale));
}
