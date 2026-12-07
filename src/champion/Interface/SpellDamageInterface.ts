/** Les stats dont un terme de dégâts dépend (celles du lanceur, ou de la cible pour `target*`). */
export type DamageStat =
  | 'ad'
  | 'bonusAd'
  | 'baseAd'
  | 'ap'
  | 'bonusHealth'
  | 'maxHealth'
  | 'armor'
  | 'bonusArmor'
  | 'magicResist'
  | 'bonusMagicResist'
  | 'maxMana'
  | 'targetMaxHealth'
  | 'targetCurrentHealth'
  | 'targetMissingHealth';

export type DamageType = 'physical' | 'magic' | 'true';

/** Un terme d'une somme : `stat` nul = points de dégâts fixes. Ratios en proportion (0.6 = 60 %). */
export interface DamageTermInterface {
  stat: DamageStat | null;
  /** Une valeur par rang du sort (longueur `maxRank`) ; absent quand `byLevel` est donné. */
  values?: number[];
  /** Une valeur par niveau du champion (18 valeurs, niveau 1 à 18) quand le terme suit le niveau, pas le rang. */
  byLevel?: number[];
}

export interface DamageComponentInterface {
  /** Nom de la formule de Riot (`QDamage`) ou de la valeur du sort quand il n'y a pas de formule. */
  id: string;
  type: DamageType;
  /** La composante vaut la somme de ses termes. */
  terms: DamageTermInterface[];
  /** `id` de la composante conservée dont celle-ci dérive (formule modifiée de Riot) : même frappe, pas à additionner. */
  variantOf?: string;
  /** Nombre de coups quand la formule est par coup et que le nombre est connu. */
  hits?: number;
}

/** Les dégâts directs d'un sort (identiques dans toutes les langues). */
export interface SpellDamageInterface {
  maxRank: number;
  components: DamageComponentInterface[];
}
