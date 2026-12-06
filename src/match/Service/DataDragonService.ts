import { Injectable } from '@nestjs/common';
import { RiotCacheService } from './RiotCacheService';
import { StaticDataInterface } from '../Interface/StaticDataInterface';
import { riotUnavailable } from '../Exception/RiotException';

const DAY_MS = 86_400_000;
const BASE = 'https://ddragon.leagueoflegends.com';

interface RunesStyleRaw {
  id: number;
  name: string;
  icon: string;
  slots: { runes: { id: number; name: string; icon: string }[] }[];
}

/** Les données statiques publiques de Data Dragon (pas de clé), gardées un jour en base. */
@Injectable()
export class DataDragonService {
  constructor(private readonly cache: RiotCacheService) {}

  async getStatic(lang: string): Promise<StaticDataInterface> {
    const version = await this.cache.remember<string>('static:version', DAY_MS / 4, async () => {
      const versions = await this.fetchJson<string[]>(`${BASE}/api/versions.json`);

      return versions[0];
    });

    if (!version) {
      throw riotUnavailable();
    }

    const data = await this.cache.remember<StaticDataInterface>(`static:v1:${version}:${lang}`, DAY_MS, () =>
      this.load(version, lang),
    );

    if (!data) {
      throw riotUnavailable();
    }

    return data;
  }

  private async load(version: string, lang: string): Promise<StaticDataInterface> {
    const cdn = `${BASE}/cdn/${version}/data/${lang}`;
    const [summoner, runes, items] = await Promise.all([
      this.fetchJson<{ data: Record<string, { key: string; name: string; image: { full: string } }> }>(
        `${cdn}/summoner.json`,
      ),
      this.fetchJson<RunesStyleRaw[]>(`${cdn}/runesReforged.json`),
      this.fetchJson<{ data: Record<string, { name: string; gold: { total: number } }> }>(`${cdn}/item.json`),
    ]);

    return {
      version,
      summoners: Object.fromEntries(
        Object.values(summoner.data).map((spell) => [Number(spell.key), { name: spell.name, image: spell.image.full }]),
      ),
      runes: Object.fromEntries(
        runes.flatMap((style): [number, { name: string; icon: string }][] => [
          [style.id, { name: style.name, icon: style.icon }],
          ...style.slots.flatMap((slot) =>
            slot.runes.map((rune): [number, { name: string; icon: string }] => [
              rune.id,
              { name: rune.name, icon: rune.icon },
            ]),
          ),
        ]),
      ),
      items: Object.fromEntries(
        Object.entries(items.data).map(([id, item]) => [Number(id), { name: item.name, gold: item.gold.total }]),
      ),
    };
  }

  private async fetchJson<T>(url: string): Promise<T> {
    const response = await fetch(url);

    if (!response.ok) {
      throw riotUnavailable();
    }

    return (await response.json()) as T;
  }
}
