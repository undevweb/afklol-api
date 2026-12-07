import { SpellSlotEnum } from '../Enum/SpellSlotEnum';
import { SpellDamageInterface } from './SpellDamageInterface';
import { SpellTranslationInterface } from './SpellTranslationInterface';

export interface SpellInterface {
  id?: string;
  slot?: SpellSlotEnum;
  name?: string;
  description?: string;
  image?: string;
  animation?: string | null;
  /** Dégâts directs, identiques dans toutes les langues ; `null` si le sort n'en a pas (ou illisibles). */
  damage?: SpellDamageInterface | null;
  championId?: string;
  translations?: SpellTranslationInterface[];
}
