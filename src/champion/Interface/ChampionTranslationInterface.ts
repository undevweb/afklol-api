import { LocaleEnum } from '../Enum/LocaleEnum';

export interface ChampionTranslationInterface {
  id?: string;
  locale?: LocaleEnum;
  name?: string;
  title?: string;
  blurb?: string;
  lore?: string;
  allyTips?: string[];
  enemyTips?: string[];
  championId?: string;
}
