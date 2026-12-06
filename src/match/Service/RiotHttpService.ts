import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WinstonLogger } from '../../logger/winston-logger';
import { MAX_QUEUE, RiotRateLimiterService } from './RiotRateLimiterService';
import { RiotException, riotRateLimited, riotUnavailable } from '../Exception/RiotException';

/** Au-delà de cette attente demandée par Riot, on rend la main au visiteur au lieu de le faire patienter. */
const MAX_RETRY_WAIT_SECONDS = 20;
const MAX_ATTEMPTS = 3;

/**
 * Les appels à l'API Riot (Account-V1, Match-V5) : clé `RIOT_API_KEY` côté serveur seulement, cadence limitée, reprise
 * après un 429 en respectant `Retry-After`. Rend null pour un 404 (joueur ou partie inconnus).
 * Limites de la clé de développement par défaut (20/s, 100/2 min) ; une clé de production les relève via
 * `RIOT_RATE_PER_SECOND` et `RIOT_RATE_PER_2MIN`.
 */
@Injectable()
export class RiotHttpService {
  private readonly limiter: RiotRateLimiterService;

  constructor(
    private readonly config: ConfigService,
    private readonly logger: WinstonLogger,
  ) {
    this.limiter = new RiotRateLimiterService([
      { count: Number(config.get('RIOT_RATE_PER_SECOND') ?? 20), windowMs: 1000 },
      { count: Number(config.get('RIOT_RATE_PER_2MIN') ?? 100), windowMs: 120_000 },
    ]);
  }

  /** Vrai si la clé a de la marge : les appels facultatifs (essais de tags, icône) s'arrêtent sinon. */
  canSpare(): boolean {
    return this.limiter.pending < 5 && this.limiter.retryAfterSeconds <= 2;
  }

  /** `host` : une route régionale (`europe`) ou une plateforme (`euw1`). */
  async get<T>(host: string, path: string): Promise<T | null> {
    const apiKey = this.config.get<string>('RIOT_API_KEY');

    if (!apiKey) {
      this.logger.error('RIOT_API_KEY manquante', undefined, 'RIOT');
      throw riotUnavailable();
    }

    for (let attempt = 1; ; attempt++) {
      if (this.limiter.pending >= MAX_QUEUE || this.limiter.retryAfterSeconds > MAX_RETRY_WAIT_SECONDS) {
        throw riotRateLimited(Math.max(this.limiter.retryAfterSeconds, 5));
      }

      await this.limiter.acquire();

      let response: Response;

      try {
        response = await fetch(`https://${host}.api.riotgames.com${path}`, { headers: { 'X-Riot-Token': apiKey } });
      } catch (error) {
        this.logger.error(`Riot injoignable : ${String(error)}`, undefined, 'RIOT');
        throw riotUnavailable();
      }

      if (response.status === 404) {
        return null;
      }

      if (response.status === 429) {
        const retryAfter = Number(response.headers.get('Retry-After')) || 1;

        this.limiter.pause(retryAfter * 1000);
        this.logger.warn(`Riot 429 sur ${path}, Retry-After ${retryAfter}s`, 'RIOT');

        if (attempt >= MAX_ATTEMPTS || retryAfter > MAX_RETRY_WAIT_SECONDS) {
          throw riotRateLimited(retryAfter);
        }

        continue;
      }

      if (!response.ok) {
        // 401/403 : clé refusée ; le visiteur n'y peut rien, l'exploitant le lit dans les logs.
        this.logger.error(`Riot ${response.status} sur ${path}`, undefined, 'RIOT');
        throw response.status === 400 ? new RiotException(400, 'RIOT_BAD_REQUEST') : riotUnavailable();
      }

      return (await response.json()) as T;
    }
  }
}
