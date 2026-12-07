/**
 * Les stats chiffrées d'un objet, tirées du bloc `<stats>` de sa description anglaise (le champ `stats` de Data Dragon
 * oublie pénétrations, critiques, hâte, vampirisme...). Les pourcentages sont des nombres en pour cent (`25` = 25 %).
 * Une clé absente = l'objet ne donne pas cette stat.
 */
export interface ItemStatsInterface {
  attackDamage?: number;
  abilityPower?: number;
  health?: number;
  mana?: number;
  armor?: number;
  magicResist?: number;
  /** % */
  attackSpeed?: number;
  /** % */
  critChance?: number;
  /** % de dégâts critiques en plus. */
  critDamage?: number;
  /** % */
  lifeSteal?: number;
  /** % */
  omnivamp?: number;
  abilityHaste?: number;
  lethality?: number;
  /** % de pénétration d'armure. */
  armorPenetrationPercent?: number;
  magicPenetrationFlat?: number;
  /** % */
  magicPenetrationPercent?: number;
  moveSpeedFlat?: number;
  /** % */
  moveSpeedPercent?: number;
  /** % de la régénération de vie de base. */
  baseHealthRegen?: number;
  /** % de la régénération de mana de base. */
  baseManaRegen?: number;
  /** % */
  tenacity?: number;
  /** % */
  healShieldPower?: number;
  goldPer10?: number;
  adaptiveForce?: number;
}
