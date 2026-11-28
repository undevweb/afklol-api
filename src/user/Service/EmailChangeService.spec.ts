import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { EmailChangeService } from './EmailChangeService';
import { PasswordCheckService } from './PasswordCheckService';
import { RateLimiterService } from './RateLimiterService';

interface FakeUser {
  id: string;
  email?: string | null;
  emailVerified?: boolean;
  displayName?: string;
  emailVerificationToken?: string | null;
}

interface Options {
  /** Le hash du mot de passe local du compte, absent pour un compte sans mot de passe (Discord seul). */
  localPassword?: string;
  holders?: FakeUser[];
  mailFails?: boolean;
}

/** Faux dépôts et faux courrier qui notent ce qu'on leur demande. « Bon » mot de passe : `hash:<mot de passe>`. */
function setup(user: FakeUser | null, options: Options = {}) {
  const saved: FakeUser[] = [];
  const sent: Array<{ to: string; token: string }> = [];
  const users = {
    findOneBy: ({ id }: { id: string }) => Promise.resolve(user && user.id === id ? { ...user } : null),
    findAllByEmail: () => Promise.resolve(options.holders ?? []),
    save: (value: FakeUser) => {
      saved.push(value);

      return Promise.resolve(value);
    },
  };
  const local = {
    findByUserId: () => Promise.resolve(options.localPassword ? { password: options.localPassword } : null),
  };
  const encr = {
    useBcryptCompare: (value: string, hash: string) => Promise.resolve(hash === `hash:${value}`),
  };
  const mail = {
    sendConfirmationEmail: (to: string, _name: string, token: string) => {
      if (options.mailFails) {
        return Promise.reject(new Error('SMTP en panne'));
      }
      sent.push({ to, token });

      return Promise.resolve();
    },
  };

  return {
    service: new EmailChangeService(
      users as never,
      new PasswordCheckService(local as never, encr as never, new RateLimiterService()),
      mail as never,
    ),
    saved,
    sent,
  };
}

const marie: FakeUser = { id: 'u1', email: 'ancienne@example.com', emailVerified: true, displayName: 'Marie' };

describe('EmailChangeService', () => {
  it('enregistre la nouvelle adresse comme NON confirmée, avec un jeton neuf, et envoie le courrier', async () => {
    const { service, saved, sent } = setup(marie);

    const result = await service.change('u1', '  Nouvelle@Example.com ');

    expect(result).toEqual({ email: 'Nouvelle@Example.com', emailVerified: false });
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ email: 'Nouvelle@Example.com', emailVerified: false });
    expect(saved[0].emailVerificationToken).toMatch(/^[0-9a-f]{64}$/);
    expect(sent).toEqual([{ to: 'Nouvelle@Example.com', token: saved[0].emailVerificationToken }]);
  });

  it('enregistre quand même l’adresse si le courrier ne part pas (pas de SMTP en local ou en staging)', async () => {
    const { service, saved } = setup(marie, { mailFails: true });

    await expect(service.change('u1', 'nouvelle@example.com')).resolves.toEqual({
      email: 'nouvelle@example.com',
      emailVerified: false,
    });
    expect(saved).toHaveLength(1);
  });

  it('ne fait rien quand l’adresse est la même (casse comprise), sans perdre la confirmation', async () => {
    const { service, saved, sent } = setup(marie);

    await expect(service.change('u1', 'ANCIENNE@example.com')).resolves.toEqual({
      email: 'ancienne@example.com',
      emailVerified: true,
    });
    expect(saved).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  it('refuse une adresse confirmée ailleurs, mais accepte une adresse seulement déclarée ailleurs', async () => {
    const verified = setup(marie, { holders: [{ id: 'u2', email: 'x@example.com', emailVerified: true }] });

    await expect(verified.service.change('u1', 'x@example.com')).rejects.toThrow(
      new ConflictException('EMAIL_ALREADY_USED'),
    );
    expect(verified.saved).toHaveLength(0);

    const declared = setup(marie, { holders: [{ id: 'u2', email: 'x@example.com', emailVerified: false }] });

    await expect(declared.service.change('u1', 'x@example.com')).resolves.toMatchObject({ emailVerified: false });
  });

  describe('compte avec mot de passe', () => {
    it('exige le mot de passe actuel, et refuse un mauvais', async () => {
      const { service, saved } = setup(marie, { localPassword: 'hash:le-bon' });

      await expect(service.change('u1', 'nouvelle@example.com')).rejects.toThrow(
        new BadRequestException('PASSWORD_REQUIRED'),
      );
      await expect(service.change('u1', 'nouvelle@example.com', 'le-mauvais')).rejects.toThrow(
        new BadRequestException('PASSWORD_INVALID'),
      );
      expect(saved).toHaveLength(0);
    });

    it('accepte avec le bon mot de passe', async () => {
      const { service, saved } = setup(marie, { localPassword: 'hash:le-bon' });

      await service.change('u1', 'nouvelle@example.com', 'le-bon');

      expect(saved).toHaveLength(1);
    });
  });

  it('refuse une adresse vide et un compte inconnu', async () => {
    await expect(setup(marie).service.change('u1', '   ')).rejects.toThrow(new BadRequestException('EMAIL_REQUIRED'));
    await expect(setup(null).service.change('u1', 'nouvelle@example.com')).rejects.toThrow(NotFoundException);
  });
});
