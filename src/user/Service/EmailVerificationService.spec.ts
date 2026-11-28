import { BadRequestException, ConflictException, HttpException, NotFoundException } from '@nestjs/common';
import { EMAIL_VERIFICATION_COOLDOWN_MS, EmailVerificationService } from './EmailVerificationService';

interface FakeUser {
  id: string;
  email?: string | null;
  emailVerified?: boolean;
  displayName?: string;
  emailVerificationToken?: string | null;
}

/** Un faux dépôt et un faux courrier qui notent ce qu'on leur demande. */
function setup(user: FakeUser | null, options: { mailFails?: boolean } = {}) {
  const sent: Array<{ to: string; name: string; token: string }> = [];
  const saved: FakeUser[] = [];
  const repository = {
    findOneBy: ({ id }: { id: string }) => Promise.resolve(user && user.id === id ? { ...user } : null),
    save: (value: FakeUser) => {
      saved.push(value);

      return Promise.resolve(value);
    },
  };
  const mail = {
    sendConfirmationEmail: (to: string, name: string, token: string) => {
      if (options.mailFails) {
        return Promise.reject(new Error('SMTP en panne'));
      }
      sent.push({ to, name, token });

      return Promise.resolve();
    },
  };

  return { service: new EmailVerificationService(repository as never, mail as never), sent, saved };
}

const T0 = 1_800_000_000_000;
const unverified = {
  id: 'u1',
  email: 'moi@example.com',
  emailVerified: false,
  displayName: 'Marie',
  emailVerificationToken: 'ancien',
};

describe('EmailVerificationService', () => {
  it('écrit à l’adresse du compte avec un jeton neuf, et le remplace en base', async () => {
    const { service, sent, saved } = setup(unverified);

    await service.resend('u1', T0);

    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: 'moi@example.com', name: 'Marie' });
    expect(sent[0].token).toMatch(/^[0-9a-f]{64}$/);
    expect(sent[0].token).not.toBe('ancien');
    expect(saved).toEqual([{ ...unverified, emailVerificationToken: sent[0].token }]);
  });

  it('donne un jeton différent à chaque envoi', async () => {
    const { service, sent } = setup(unverified);

    await service.resend('u1', T0);
    await service.resend('u1', T0 + EMAIL_VERIFICATION_COOLDOWN_MS);

    expect(sent[0].token).not.toBe(sent[1].token);
  });

  it('répond « introuvable » pour un compte qui n’existe pas', async () => {
    const { service, sent } = setup(null);

    await expect(service.resend('u1', T0)).rejects.toBeInstanceOf(NotFoundException);
    expect(sent).toHaveLength(0);
  });

  it.each([undefined, null, ''])('refuse un compte sans adresse (%p), sans rien envoyer', async (email) => {
    const { service, sent } = setup({ id: 'u1', email, emailVerified: false });

    await expect(service.resend('u1', T0)).rejects.toMatchObject({ message: 'EMAIL_MISSING' });
    await expect(service.resend('u1', T0)).rejects.toBeInstanceOf(BadRequestException);
    expect(sent).toHaveLength(0);
  });

  it('refuse une adresse déjà confirmée, sans rien envoyer', async () => {
    const { service, sent, saved } = setup({ ...unverified, emailVerified: true });

    await expect(service.resend('u1', T0)).rejects.toMatchObject({ message: 'EMAIL_ALREADY_VERIFIED' });
    await expect(service.resend('u1', T0)).rejects.toBeInstanceOf(ConflictException);
    expect(sent).toHaveLength(0);
    expect(saved).toHaveLength(0);
  });

  describe('délai entre deux envois', () => {
    it('refuse (429) un deuxième envoi dans la minute, sans écrire ni changer le jeton', async () => {
      const { service, sent, saved } = setup(unverified);
      await service.resend('u1', T0);

      const error = await service.resend('u1', T0 + EMAIL_VERIFICATION_COOLDOWN_MS - 1).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(429);
      expect((error as HttpException).message).toBe('EMAIL_VERIFICATION_TOO_SOON');
      expect(sent).toHaveLength(1);
      expect(saved).toHaveLength(1);
    });

    it('autorise un nouvel envoi une fois le délai écoulé', async () => {
      const { service, sent } = setup(unverified);
      await service.resend('u1', T0);

      await service.resend('u1', T0 + EMAIL_VERIFICATION_COOLDOWN_MS);

      expect(sent).toHaveLength(2);
    });

    it('est propre à chaque joueur', async () => {
      const a = setup(unverified);
      await a.service.resend('u1', T0);

      const b = setup({ ...unverified, id: 'u2' });

      await expect(b.service.resend('u2', T0)).resolves.toBeUndefined();
    });
  });

  describe('quand le courrier ne part pas', () => {
    it('répond 503, garde l’ancien jeton et laisse réessayer tout de suite', async () => {
      const failing = setup(unverified, { mailFails: true });

      await expect(failing.service.resend('u1', T0)).rejects.toMatchObject({ message: 'EMAIL_SEND_FAILED' });
      expect(failing.saved).toHaveLength(0);

      // Le délai n'a pas été consommé : un deuxième essai immédiat n'est pas refusé pour « trop tôt ».
      await expect(failing.service.resend('u1', T0 + 1)).rejects.toMatchObject({ message: 'EMAIL_SEND_FAILED' });
    });
  });
});
