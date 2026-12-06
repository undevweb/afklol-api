import { Injectable } from '@nestjs/common';
import { RiotCacheRepository } from '../Database/Repository/RiotCacheRepository';

const PURGE_EVERY_MS = 3_600_000;

/** Le cache en base des réponses de Riot : moins d'appels (limites de la clé), pages instantanées au 2e passage. */
@Injectable()
export class RiotCacheService {
  private readonly inFlight = new Map<string, Promise<unknown>>();
  private lastPurge = 0;

  constructor(private readonly repository: RiotCacheRepository) {}

  /**
   * Rend la valeur en cache, sinon la charge et la garde `ttlMs` (null : pour toujours). Un chargement qui rend null
   * (inconnu chez Riot) n'est pas gardé. Deux demandes simultanées de la même clé ne font qu'un chargement.
   */
  async remember<T>(key: string, ttlMs: number | null, load: () => Promise<T | null>): Promise<T | null> {
    const cached = await this.repository.findPayload(key, new Date());

    if (cached !== null) {
      return cached as T;
    }

    const running = this.inFlight.get(key);

    if (running) {
      return (await running) as T | null;
    }

    const loading = (async () => {
      const value = await load();

      if (value !== null) {
        await this.repository.upsertPayload(key, value, ttlMs === null ? null : new Date(Date.now() + ttlMs));
        await this.purgeSometimes();
      }

      return value;
    })();

    this.inFlight.set(key, loading);

    try {
      return await loading;
    } finally {
      this.inFlight.delete(key);
    }
  }

  private async purgeSometimes(): Promise<void> {
    if (Date.now() - this.lastPurge > PURGE_EVERY_MS) {
      this.lastPurge = Date.now();
      await this.repository.deleteExpired(new Date());
    }
  }
}
