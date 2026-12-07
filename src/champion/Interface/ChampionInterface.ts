import { ChampionStatsInterface } from './ChampionStatsInterface';
import { ChampionInfoInterface } from './ChampionInfoInterface';
import { ChampionTranslationInterface } from './ChampionTranslationInterface';
import { SkinInterface } from './SkinInterface';
import { SpellInterface } from './SpellInterface';

export interface ChampionInterface {
  id?: string;
  /** Identifiant Riot du champion (clé de Data Dragon), utilisé dans les adresses du front. */
  key?: number;
  name?: string;
  title?: string;
  avatar?: string;
  priceRP?: number | null;
  pricePI?: number | null;
  blurb?: string;
  lore?: string;
  lanes?: string[];
  /** Régions de Runeterra (`noxus`, `ionia`...). */
  regions?: string[];
  /** Peuples (`yordle`, `vastaya`, `darkin`). */
  races?: string[];
  /** Classes (`mage`, `tank`...). */
  classes?: string[];
  allyTips?: string[];
  enemyTips?: string[];
  free?: boolean;
  info?: ChampionInfoInterface;
  /** Stats de base (Data Dragon) ; `null` tant que l'import n'a pas eu lieu. */
  stats?: ChampionStatsInterface | null;
  skins?: SkinInterface[];
  spells?: SpellInterface[];
  /** Les textes dans chaque langue (base) ; les réponses publiques les aplatissent dans `name`, `title`... */
  translations?: ChampionTranslationInterface[];
}
