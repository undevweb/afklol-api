import { RiotCacheService } from './RiotCacheService';
import { RiotCacheRepository } from '../Database/Repository/RiotCacheRepository';

describe('RiotCacheService', () => {
  const store = new Map<string, unknown>();
  const repository = {
    findPayload: jest.fn((key: string) => Promise.resolve(store.get(key) ?? null)),
    upsertPayload: jest.fn((key: string, payload: unknown) => {
      store.set(key, payload);

      return Promise.resolve();
    }),
    deleteExpired: jest.fn(() => Promise.resolve()),
  };
  const service = new RiotCacheService(repository as unknown as RiotCacheRepository);

  beforeEach(() => store.clear());

  it('charge une fois puis relit le cache', async () => {
    const load = jest.fn().mockResolvedValue({ a: 1 });

    await service.remember('k', 1000, load);
    await expect(service.remember('k', 1000, load)).resolves.toEqual({ a: 1 });
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('ne garde pas un résultat nul', async () => {
    const load = jest.fn().mockResolvedValue(null);

    await service.remember('k', 1000, load);
    await service.remember('k', 1000, load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('regroupe deux demandes simultanées', async () => {
    const load = jest.fn().mockResolvedValue('x');

    await Promise.all([service.remember('k2', null, load), service.remember('k2', null, load)]);
    expect(load).toHaveBeenCalledTimes(1);
  });
});
