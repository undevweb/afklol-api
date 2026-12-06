import { ConfigService } from '@nestjs/config';
import { WinstonLogger } from '../../logger/winston-logger';
import { restoreFetch } from '../../../test/helpers/fetchMock';
import { RiotHttpService } from './RiotHttpService';

const logger = { error: jest.fn(), warn: jest.fn() } as unknown as WinstonLogger;
const service = (env: Record<string, string> = { RIOT_API_KEY: 'clé' }) =>
  new RiotHttpService({ get: (name: string) => env[name] } as unknown as ConfigService, logger);

const reply = (status: number, body: unknown = {}, headers: Record<string, string> = {}) => ({
  ok: status < 300,
  status,
  headers: { get: (name: string) => headers[name] ?? null },
  json: () => Promise.resolve(body),
});

describe('RiotHttpService', () => {
  afterEach(restoreFetch);

  it('appelle l’hôte régional avec la clé en en-tête', async () => {
    const fetchMock = jest.fn().mockResolvedValue(reply(200, { ok: 1 }));
    global.fetch = fetchMock;

    await expect(service().get('europe', '/lol/x')).resolves.toEqual({ ok: 1 });
    expect(fetchMock).toHaveBeenCalledWith('https://europe.api.riotgames.com/lol/x', {
      headers: { 'X-Riot-Token': 'clé' },
    });
  });

  it('rend null pour un 404', async () => {
    global.fetch = jest.fn().mockResolvedValue(reply(404));

    await expect(service().get('europe', '/lol/x')).resolves.toBeNull();
  });

  it('refuse sans clé, sans appeler Riot', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock;

    await expect(service({}).get('europe', '/lol/x')).rejects.toMatchObject({ status: 502 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('attend Retry-After puis réessaie après un 429', async () => {
    jest.useFakeTimers({ advanceTimers: true });
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(reply(429, {}, { 'Retry-After': '2' }))
      .mockResolvedValueOnce(reply(200, { ok: 1 }));
    global.fetch = fetchMock;

    const result = service().get('europe', '/lol/x');
    await jest.advanceTimersByTimeAsync(2100);

    await expect(result).resolves.toEqual({ ok: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });

  it('rend 429 au visiteur quand Riot demande une longue attente', async () => {
    global.fetch = jest.fn().mockResolvedValue(reply(429, {}, { 'Retry-After': '90' }));

    await expect(service().get('europe', '/lol/x')).rejects.toMatchObject({
      status: 429,
      response: { message: 'RIOT_RATE_LIMITED', retryAfter: 90 },
    });
  });

  it('traduit une clé refusée (403) en 502 sans fuite de détail', async () => {
    global.fetch = jest.fn().mockResolvedValue(reply(403));

    await expect(service().get('europe', '/lol/x')).rejects.toMatchObject({
      status: 502,
      response: { message: 'RIOT_UNAVAILABLE' },
    });
  });
});
