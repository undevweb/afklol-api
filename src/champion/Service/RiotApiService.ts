import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** Un champion tel que Data Dragon le décrit (seulement les champs que l'application lit). */
export interface RiotChampionData {
  id: string;
  key: string;
  name: string;
  title: string;
  blurb: string;
  lore: string;
  allytips: string[];
  enemytips: string[];
  info: { attack: number; defense: number; magic: number; difficulty: number };
  skins: { id: string; num: number; name: string; parentSkin?: number }[];
  spells: {
    id: string;
    name: string;
    description: string;
    tooltip: string;
    maxrank: number;
    image: { full: string };
  }[];
  passive: { name: string; description: string; image: { full: string } };
  stats: Record<string, number>;
}

/** Un objet tel que Data Dragon (`item.json`) le décrit (seulement les champs que l'application lit). */
export interface RiotItemData {
  name: string;
  description: string;
  plaintext?: string;
  image: { full: string };
  gold: { base: number; total: number; sell: number; purchasable: boolean };
  tags?: string[];
  from?: string[];
  into?: string[];
  maps?: Record<string, boolean>;
  requiredChampion?: string;
}

const VERSIONS_URL = 'https://ddragon.leagueoflegends.com/api/versions.json';
const CHAMPIONS_URL = (version: string, lang: string) =>
  `https://ddragon.leagueoflegends.com/cdn/${version}/data/${lang}/champion.json`;
const CHAMPION_URL = (version: string, lang: string, id: string) =>
  `https://ddragon.leagueoflegends.com/cdn/${version}/data/${lang}/champion/${id}.json`;
const ITEMS_URL = (version: string, lang: string) =>
  `https://ddragon.leagueoflegends.com/cdn/${version}/data/${lang}/item.json`;
const ROTATION_URL = 'https://euw1.api.riotgames.com/lol/platform/v3/champion-rotations';

/** Data Dragon (catalogue, public) et l'API Riot (rotation gratuite, clé `RIOT_API_KEY`). */
@Injectable()
export class RiotApiService {
  constructor(private readonly config: ConfigService) {}

  async fetchLatestVersion(): Promise<string> {
    const versions = await this.get<string[]>(VERSIONS_URL);

    return versions[0];
  }

  async fetchChampions(version: string, lang: string): Promise<RiotChampionData[]> {
    const list = await this.get<{ data: Record<string, { id: string }> }>(CHAMPIONS_URL(version, lang));
    const champions: RiotChampionData[] = [];

    for (const { id } of Object.values(list.data)) {
      const detail = await this.get<{ data: Record<string, RiotChampionData> }>(CHAMPION_URL(version, lang, id));

      champions.push(Object.values(detail.data)[0]);
    }

    return champions;
  }

  /** Tous les objets de Data Dragon dans la langue demandée (identifiant → données). */
  async fetchItems(version: string, lang: string): Promise<Record<string, RiotItemData>> {
    return (await this.get<{ data: Record<string, RiotItemData> }>(ITEMS_URL(version, lang))).data;
  }

  /** Les clés Riot des champions de la rotation gratuite. */
  async fetchFreeChampionKeys(): Promise<number[]> {
    const apiKey = this.config.get<string>('RIOT_API_KEY');

    if (!apiKey) {
      throw new Error('RIOT_API_KEY manquante : impossible de lire la rotation gratuite.');
    }

    // Riot a renommé les champs (2026) : `sr` = rotation de la Faille de l'invocateur, `newplayer` = débutants.
    // `freeChampionIds` est l'ancien nom, gardé au cas où l'API reviendrait en arrière.
    const rotation = await this.get<{ sr?: number[]; freeChampionIds?: number[] }>(ROTATION_URL, {
      'X-Riot-Token': apiKey,
    });
    const keys = rotation.sr ?? rotation.freeChampionIds;

    if (!Array.isArray(keys)) {
      throw new Error('Réponse inattendue de la rotation gratuite Riot (ni `sr` ni `freeChampionIds`).');
    }

    return keys;
  }

  private async get<T>(url: string, headers: Record<string, string> = {}): Promise<T> {
    const response = await fetch(url, { headers });

    if (!response.ok) {
      throw new Error(`Erreur API Riot ${response.status} : GET ${url}`);
    }

    return (await response.json()) as T;
  }
}
