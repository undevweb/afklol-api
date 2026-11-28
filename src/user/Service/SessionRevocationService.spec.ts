import { RefreshTokenRepository } from '../Database/Repository/RefreshTokenRepository';
import { SessionRevocationService } from './SessionRevocationService';

function setup() {
  const revoked: string[] = [];
  const repository = { revokeAllToken: (userId: string) => Promise.resolve(void revoked.push(userId)) };

  return { revoked, service: new SessionRevocationService(repository as unknown as RefreshTokenRepository) };
}

describe('SessionRevocationService', () => {
  it('ferme les sessions en base, puis prévient les abonnés', async () => {
    const { service, revoked } = setup();
    const heard: string[] = [];
    service.onRevoked((userId) => heard.push(userId));

    await service.revokeAll('u1');

    expect(revoked).toEqual(['u1']);
    expect(heard).toEqual(['u1']);
  });

  it('ne fait rien pour un identifiant vide', async () => {
    const { service, revoked } = setup();
    const heard: string[] = [];
    service.onRevoked((userId) => heard.push(userId));

    await service.revokeAll('');

    expect(revoked).toEqual([]);
    expect(heard).toEqual([]);
  });

  it('prévient sans rien fermer quand les sessions sont déjà parties (compte supprimé)', () => {
    const { service, revoked } = setup();
    const heard: string[] = [];
    service.onRevoked((userId) => heard.push(userId));

    service.notify('u1');

    expect(revoked).toEqual([]);
    expect(heard).toEqual(['u1']);
  });

  it('un abonné en échec n’empêche ni les autres d’être prévenus, ni la fermeture', async () => {
    const { service, revoked } = setup();
    const heard: string[] = [];
    service.onRevoked(() => {
      throw new Error('abonné en panne');
    });
    service.onRevoked((userId) => heard.push(userId));

    await expect(service.revokeAll('u1')).resolves.toBeUndefined();

    expect(revoked).toEqual(['u1']);
    expect(heard).toEqual(['u1']);
  });

  it('ne prévient plus un abonné désabonné', async () => {
    const { service } = setup();
    const heard: string[] = [];
    const stop = service.onRevoked((userId) => heard.push(userId));

    stop();
    await service.revokeAll('u1');

    expect(heard).toEqual([]);
  });
});
