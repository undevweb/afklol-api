import { ConfigService } from '@nestjs/config';
import { respondWith, restoreFetch } from '../../../test/helpers/fetchMock';
import { RiotApiService } from './RiotApiService';

const service = (apiKey?: string) => new RiotApiService({ get: () => apiKey } as unknown as ConfigService);

describe('RiotApiService — rotation gratuite', () => {
  afterEach(restoreFetch);

  it('lit la rotation de la Faille dans `sr` (format actuel de Riot)', async () => {
    const fetchMock = respondWith({ body: { sr: [29, 30], newplayer: [17] } });

    await expect(service('clé').fetchFreeChampionKeys()).resolves.toEqual([29, 30]);
    expect((fetchMock.mock.calls[0] as [string, { headers: Record<string, string> }])[1].headers).toMatchObject({
      'X-Riot-Token': 'clé',
    });
  });

  it('accepte encore l’ancien nom `freeChampionIds`', async () => {
    respondWith({ body: { freeChampionIds: [1, 2] } });

    await expect(service('clé').fetchFreeChampionKeys()).resolves.toEqual([1, 2]);
  });

  it('refuse une réponse sans rotation plutôt que de vider la rotation en base', async () => {
    respondWith({ body: { autre: [] } });

    await expect(service('clé').fetchFreeChampionKeys()).rejects.toThrow('Réponse inattendue');
  });

  it('exige la clé', async () => {
    await expect(service().fetchFreeChampionKeys()).rejects.toThrow('RIOT_API_KEY manquante');
  });
});
