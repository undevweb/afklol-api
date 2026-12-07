import { LocaleEnum } from '../Enum/LocaleEnum';
import { ItemInterface } from '../Interface/ItemInterface';
import { ItemStatsInterface } from '../Interface/ItemStatsInterface';
import { ItemTranslationInterface } from '../Interface/ItemTranslationInterface';
import { RiotItemData } from '../Service/RiotApiService';

/** La Faille de l'invocateur dans `maps` de Data Dragon. */
export const SUMMONERS_RIFT_MAP = '11';

const ITEM_IMAGE_URL = (version: string, file: string) =>
  `https://ddragon.leagueoflegends.com/cdn/${version}/img/item/${file}`;

/** Libellé anglais de la description → clé de stat, selon que la valeur est en `%` ou non. */
const STAT_LABELS: Record<string, { flat?: keyof ItemStatsInterface; percent?: keyof ItemStatsInterface }> = {
  'Attack Damage': { flat: 'attackDamage' },
  'Ability Power': { flat: 'abilityPower' },
  Health: { flat: 'health' },
  Mana: { flat: 'mana' },
  Armor: { flat: 'armor' },
  'Magic Resist': { flat: 'magicResist' },
  'Attack Speed': { percent: 'attackSpeed' },
  'Critical Strike Chance': { percent: 'critChance' },
  'Critical Strike Damage': { percent: 'critDamage' },
  'Life Steal': { percent: 'lifeSteal' },
  Omnivamp: { percent: 'omnivamp' },
  'Ability Haste': { flat: 'abilityHaste' },
  Lethality: { flat: 'lethality' },
  'Armor Penetration': { percent: 'armorPenetrationPercent' },
  'Magic Penetration': { flat: 'magicPenetrationFlat', percent: 'magicPenetrationPercent' },
  'Move Speed': { flat: 'moveSpeedFlat', percent: 'moveSpeedPercent' },
  'Base Health Regen': { percent: 'baseHealthRegen' },
  'Base Mana Regen': { percent: 'baseManaRegen' },
  Tenacity: { percent: 'tenacity' },
  'Heal and Shield Power': { percent: 'healShieldPower' },
  'Gold Per 10 Seconds': { flat: 'goldPer10' },
  'Adaptive Force': { flat: 'adaptiveForce' },
};

/**
 * Les stats chiffrées d'un objet, lues dans le bloc `<stats>` de sa description **anglaise** (les libellés changent
 * avec la langue). Un libellé inconnu est ignoré. Le champ `stats` de Data Dragon est incomplet (pas de pénétrations,
 * de dégâts critiques, de hâte, de vampirisme...), d'où cette lecture.
 */
export function itemStatsFromDescription(description: string): ItemStatsInterface {
  const block = /<stats>(.*?)<\/stats>/s.exec(description)?.[1];
  const stats: Record<string, number> = {};

  if (!block) {
    return stats;
  }

  for (const line of block.split('<br>')) {
    const match = /^\s*<attention>\s*([+-]?\d+(?:\.\d+)?)\s*(%?)\s*<\/attention>\s*(.+?)\s*$/.exec(line);
    const target = match ? STAT_LABELS[match[3]] : undefined;
    const key = match?.[2] ? target?.percent : target?.flat;

    if (match && key) {
      stats[key] = Number(match[1]);
    }
  }

  return stats;
}

/** Les champs communs à toutes les langues (à lire dans les données anglaises : les stats en dépendent). */
export function itemFromRiot(id: string, data: RiotItemData, version: string): ItemInterface {
  return {
    key: Number(id),
    image: ITEM_IMAGE_URL(version, data.image.full),
    gold: { base: data.gold.base, total: data.gold.total, sell: data.gold.sell },
    purchasable: data.gold.purchasable,
    tags: data.tags ?? [],
    from: (data.from ?? []).map(Number),
    into: (data.into ?? []).map(Number),
    stats: itemStatsFromDescription(data.description),
    requiredChampion: data.requiredChampion ?? null,
  };
}

export function itemTranslationFromRiot(data: RiotItemData, locale: LocaleEnum): ItemTranslationInterface {
  return { locale, name: data.name, plaintext: data.plaintext ?? '', description: data.description };
}

/** Les objets de la Faille de l'invocateur (identifiant → données), les autres cartes sont écartées. */
export function summonersRiftItems(data: Record<string, RiotItemData>): [string, RiotItemData][] {
  return Object.entries(data).filter(([, item]) => item.maps?.[SUMMONERS_RIFT_MAP] === true);
}
