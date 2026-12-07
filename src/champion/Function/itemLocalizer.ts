import { LocaleEnum } from '../Enum/LocaleEnum';
import { ItemInterface } from '../Interface/ItemInterface';
import { pickTranslation } from './championLocalizer';

/** Aplatit les traductions d'un objet dans la langue demandée (français si elle manque). */
export function localizeItem(item: ItemInterface, locale: LocaleEnum): ItemInterface {
  const { translations, ...rest } = item;
  const translation = pickTranslation(translations, locale);

  return { ...rest, name: translation?.name, plaintext: translation?.plaintext, description: translation?.description };
}
