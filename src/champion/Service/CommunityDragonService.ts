import { Injectable } from '@nestjs/common';
import { communityDragonPatch } from '../Function/communityDragonMapper';

const CHARACTER_URL = (patch: string, apiName: string) =>
  `https://raw.communitydragon.org/${patch}/game/data/characters/${apiName}/${apiName}.bin.json`;

/** CommunityDragon (source communautaire non officielle) : attaque par niveau et dégâts des sorts. */
@Injectable()
export class CommunityDragonService {
  /**
   * Le fichier d'un champion (nom d'API), d'abord au patch donné puis dans `latest` ; `null` s'il n'existe dans aucun.
   * Une erreur autre que « introuvable » lève.
   */
  async fetchCharacter(version: string, apiName: string): Promise<unknown> {
    const name = apiName.toLowerCase();

    for (const patch of [communityDragonPatch(version), 'latest']) {
      const response = await fetch(CHARACTER_URL(patch, name));

      if (response.status === 404) {
        continue;
      }

      if (!response.ok) {
        throw new Error(`Erreur CommunityDragon ${response.status} : ${patch}/${name}`);
      }

      return response.json();
    }

    return null;
  }
}
