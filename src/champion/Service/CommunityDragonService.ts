import { Injectable } from '@nestjs/common';
import { attackDamagePerLevelFromCommunityDragon, communityDragonPatch } from '../Function/communityDragonMapper';

const CHARACTER_URL = (patch: string, apiName: string) =>
  `https://raw.communitydragon.org/${patch}/game/data/characters/${apiName}/${apiName}.bin.json`;

/** CommunityDragon (source communautaire, non officielle) : ce que Data Dragon n'a pas, comme l'attaque par niveau. */
@Injectable()
export class CommunityDragonService {
  /** L'attaque par niveau d'un champion (nom d'API en minuscules), d'abord au patch donné puis dans `latest`. */
  async fetchAttackDamagePerLevel(version: string, apiName: string): Promise<number | null> {
    const name = apiName.toLowerCase();

    for (const patch of [communityDragonPatch(version), 'latest']) {
      const response = await fetch(CHARACTER_URL(patch, name));

      if (response.status === 404) {
        continue;
      }

      if (!response.ok) {
        throw new Error(`Erreur CommunityDragon ${response.status} : ${patch}/${name}`);
      }

      return attackDamagePerLevelFromCommunityDragon(await response.json(), name);
    }

    return null;
  }
}
