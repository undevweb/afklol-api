/** Les langues du contenu de jeu (le code court sert d'URL et de clé en base). */
export enum LocaleEnum {
  FR = 'fr',
  EN = 'en',
  ES = 'es',
  IT = 'it',
  DE = 'de',
}

export const LOCALES: LocaleEnum[] = Object.values(LocaleEnum);

/** La langue d'origine du catalogue, et celle qu'on rend quand une traduction manque. */
export const DEFAULT_LOCALE = LocaleEnum.FR;

/** Le nom de la langue dans les adresses de Data Dragon. */
export const DATA_DRAGON_LANG: Record<LocaleEnum, string> = {
  [LocaleEnum.FR]: 'fr_FR',
  [LocaleEnum.EN]: 'en_US',
  [LocaleEnum.ES]: 'es_ES',
  [LocaleEnum.IT]: 'it_IT',
  [LocaleEnum.DE]: 'de_DE',
};
