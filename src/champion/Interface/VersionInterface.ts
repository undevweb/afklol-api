import { LocaleEnum } from '../Enum/LocaleEnum';

export interface VersionInterface {
  id?: string;
  name?: string;
  locales?: LocaleEnum[];
  itemLocales?: LocaleEnum[];
  statsImported?: boolean;
  communityDragonImported?: boolean;
}
