import { LocaleEnum } from '../../champion/Enum/LocaleEnum';

export interface CompositionTranslationInterface {
  id?: string;
  locale?: LocaleEnum;
  name?: string;
  /** Le plan de jeu, en quelques phrases. */
  plan?: string;
  strengths?: string[];
  weaknesses?: string[];
  compositionId?: string;
}
