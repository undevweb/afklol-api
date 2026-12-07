import { LocaleEnum } from '../Enum/LocaleEnum';
import { SpellSlotEnum } from '../Enum/SpellSlotEnum';
import { ChampionInterface } from '../Interface/ChampionInterface';
import { ChampionTranslationInterface } from '../Interface/ChampionTranslationInterface';
import { ChromaInterface } from '../Interface/ChromaInterface';
import { SkinInterface } from '../Interface/SkinInterface';
import { SpellInterface } from '../Interface/SpellInterface';
import { championStatsFromRiot } from './championStatsMapper';
import { RiotChampionData } from '../Service/RiotApiService';

const AVATAR_URL = (version: string, id: string) =>
  `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${id}.png`;
const SKIN_URL = (id: string, num: number) =>
  `https://ddragon.leagueoflegends.com/cdn/img/champion/loading/${id}_${num}.jpg`;
const SPELL_IMAGE_URL = (version: string, file: string) =>
  `https://ddragon.leagueoflegends.com/cdn/${version}/img/spell/${file}`;
const PASSIVE_IMAGE_URL = (version: string, file: string) =>
  `https://ddragon.leagueoflegends.com/cdn/${version}/img/passive/${file}`;
const SPELL_VIDEO_URL = (paddedKey: string, slot: string) =>
  `https://d28xe8vt774jo5.cloudfront.net/champion-abilities/${paddedKey}/ability_${paddedKey}_${slot}1.webm`;

const ACTIVE_SLOTS = [SpellSlotEnum.Q, SpellSlotEnum.W, SpellSlotEnum.E, SpellSlotEnum.R];

/** Les champs communs à toutes les langues d'un champion (les prix, lignes et rotation sont gérés à part). */
export function championFromRiot(data: RiotChampionData, version: string): ChampionInterface {
  return { key: Number(data.key), avatar: AVATAR_URL(version, data.id), stats: championStatsFromRiot(data) };
}

/** Les textes d'un champion dans la langue `locale` (celle dans laquelle `data` a été téléchargé). */
export function championTranslationFromRiot(data: RiotChampionData, locale: LocaleEnum): ChampionTranslationInterface {
  return {
    locale,
    name: data.name,
    title: data.title,
    blurb: data.blurb,
    lore: data.lore,
    allyTips: data.allytips,
    enemyTips: data.enemytips,
  };
}

/**
 * Les skins d'un champion, chacun avec ses chromas. Data Dragon range les deux dans `skins` : une variante porte
 * `parentSkin` (le `num` du skin dont elle est la couleur) et n'a pas d'illustration propre.
 */
export function skinsFromRiot(data: RiotChampionData, locale: LocaleEnum): SkinInterface[] {
  const chromasOf = (num: number): ChromaInterface[] =>
    data.skins
      .filter((skin) => skin.parentSkin === num)
      .map((chroma) => ({
        key: Number(chroma.id),
        num: chroma.num,
        translations: [{ locale, name: chroma.name }],
      }));

  return data.skins
    .filter((skin) => skin.parentSkin === undefined)
    .map((skin) => ({
      key: Number(skin.id),
      num: skin.num,
      translations: [{ locale, name: skin.name }],
      splashart: SKIN_URL(data.id, skin.num),
      chromas: chromasOf(skin.num),
    }));
}

export function spellsFromRiot(data: RiotChampionData, version: string, locale: LocaleEnum): SpellInterface[] {
  const paddedKey = data.key.padStart(4, '0');
  const active = ACTIVE_SLOTS.map((slot, index) => ({
    slot,
    translations: [{ locale, name: data.spells[index].name, description: data.spells[index].description }],
    image: SPELL_IMAGE_URL(version, data.spells[index].image.full),
    animation: SPELL_VIDEO_URL(paddedKey, slot),
  }));

  return [
    {
      slot: SpellSlotEnum.PASSIVE,
      translations: [{ locale, name: data.passive.name, description: data.passive.description }],
      image: PASSIVE_IMAGE_URL(version, data.passive.image.full),
      animation: SPELL_VIDEO_URL(paddedKey, 'P'),
    },
    ...active,
  ];
}
