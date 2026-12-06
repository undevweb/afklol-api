import { HttpException } from '@nestjs/common';

/** Un refus de l'API vers le front : un code stable dans `message`, jamais le détail de la réponse de Riot. */
export class RiotException extends HttpException {
  constructor(status: number, code: string, extra: Record<string, unknown> = {}) {
    super({ success: false, message: code, ...extra }, status);
  }
}

export const riotNotFound = (code: string) => new RiotException(404, code);
export const riotRateLimited = (retryAfter: number) => new RiotException(429, 'RIOT_RATE_LIMITED', { retryAfter });
export const riotUnavailable = () => new RiotException(502, 'RIOT_UNAVAILABLE');
