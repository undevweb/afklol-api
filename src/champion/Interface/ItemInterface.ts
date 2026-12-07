import { ItemStatsInterface } from './ItemStatsInterface';
import { ItemTranslationInterface } from './ItemTranslationInterface';

export interface ItemGoldInterface {
  base: number;
  total: number;
  sell: number;
}

/** Un objet de la Faille de l'invocateur. */
export interface ItemInterface {
  id?: string;
  /** Identifiant Riot de l'objet (`3031`). */
  key?: number;
  name?: string;
  /** Phrase d'accroche en texte brut. */
  plaintext?: string;
  /** Description de Data Dragon (balises `<stats>`, `<passive>`... laissées telles quelles). */
  description?: string;
  image?: string;
  gold?: ItemGoldInterface;
  purchasable?: boolean;
  tags?: string[];
  /** Clés des composants. */
  from?: number[];
  /** Clés des objets dont celui-ci est un composant. */
  into?: number[];
  stats?: ItemStatsInterface;
  /** Réservé à un champion (lance de Kalista...), sinon absent. */
  requiredChampion?: string | null;
  translations?: ItemTranslationInterface[];
}
