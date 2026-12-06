import { Injectable } from '@nestjs/common';
import { UniverseChampion } from '../Function/universeMapper';

const BASE_URL = 'https://universe-meeps.leagueoflegends.com/v1/en_us';
const PAUSE_MS = 150;

/**
 * La page Univers de Riot : le JSON public qu'elle charge elle-même (liste des champions puis une fiche par
 * champion). Pas une API documentée : lue par commande, une fois, avec une pause entre deux appels.
 */
@Injectable()
export class UniverseApiService {
  async fetchSlugs(): Promise<string[]> {
    const browse = await this.get<{ champions?: { slug?: string }[] }>(`${BASE_URL}/champion-browse/index.json`);

    return (browse.champions ?? []).map((champion) => champion.slug).filter((slug): slug is string => !!slug);
  }

  async fetchChampion(slug: string): Promise<UniverseChampion> {
    const page = await this.get<{ champion?: UniverseChampion }>(`${BASE_URL}/champions/${slug}/index.json`);

    if (!page.champion) {
      throw new Error(`Fiche Univers sans champion : ${slug}`);
    }

    await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));

    return page.champion;
  }

  private async get<T>(url: string): Promise<T> {
    const response = await fetch(url, { headers: { 'User-Agent': 'afklol-import' } });

    if (!response.ok) {
      throw new Error(`Erreur page Univers ${response.status} : GET ${url}`);
    }

    return (await response.json()) as T;
  }
}
