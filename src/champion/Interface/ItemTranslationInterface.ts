import { LocaleEnum } from '../Enum/LocaleEnum';

export interface ItemTranslationInterface {
  id?: string;
  locale?: LocaleEnum;
  name?: string;
  plaintext?: string;
  description?: string;
  itemId?: string;
}
