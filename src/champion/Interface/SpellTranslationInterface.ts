import { LocaleEnum } from '../Enum/LocaleEnum';

export interface SpellTranslationInterface {
  id?: string;
  locale?: LocaleEnum;
  name?: string;
  description?: string;
  spellId?: string;
}
