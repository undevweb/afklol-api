import { SpellSlotEnum } from '../Enum/SpellSlotEnum';
import { SpellTranslationInterface } from './SpellTranslationInterface';

export interface SpellInterface {
  id?: string;
  slot?: SpellSlotEnum;
  name?: string;
  description?: string;
  image?: string;
  animation?: string | null;
  championId?: string;
  translations?: SpellTranslationInterface[];
}
