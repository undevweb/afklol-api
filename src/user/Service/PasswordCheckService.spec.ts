import { BadRequestException, HttpException } from '@nestjs/common';
import { PASSWORD_CHECK_MAX_FAILURES, PasswordCheckService } from './PasswordCheckService';
import { RateLimiterService } from './RateLimiterService';

/** Le mot de passe « bon » d'un compte est celui qui vaut « hash:<mot de passe> ». */
function setup(passwords: Record<string, string | undefined>) {
  const local = {
    findByUserId: (userId: string) =>
      Promise.resolve(userId in passwords ? { userId, password: passwords[userId] } : null),
  };
  const encr = { useBcryptCompare: (value: string, hash: string) => Promise.resolve(hash === `hash:${value}`) };

  return new PasswordCheckService(local as never, encr as never, new RateLimiterService());
}

const code = (error: unknown) => (error as HttpException).getResponse();

describe('PasswordCheckService', () => {
  it('ne demande rien à un compte sans mot de passe (Discord, Google…)', async () => {
    const check = setup({ discord: undefined });

    await expect(check.assertCurrentPassword('discord')).resolves.toBeUndefined();
    await expect(check.assertCurrentPassword('sans-compte-local')).resolves.toBeUndefined();
  });

  it('exige le mot de passe d’un compte qui en a un, et le bon', async () => {
    const check = setup({ ada: 'hash:secret-123' });

    await expect(check.assertCurrentPassword('ada')).rejects.toThrow('PASSWORD_REQUIRED');
    await expect(check.assertCurrentPassword('ada', 'faux')).rejects.toThrow('PASSWORD_INVALID');
    await expect(check.assertCurrentPassword('ada', 'secret-123')).resolves.toBeUndefined();
  });

  it('bloque le joueur après trop de mots de passe faux, même avec le bon, et le dit (429)', async () => {
    const check = setup({ ada: 'hash:secret-123' });

    for (let i = 0; i < PASSWORD_CHECK_MAX_FAILURES; i += 1) {
      await expect(check.assertCurrentPassword('ada', 'faux')).rejects.toBeInstanceOf(BadRequestException);
    }

    const error = await check.assertCurrentPassword('ada', 'secret-123').catch((e: unknown) => e);

    expect((error as HttpException).getStatus()).toBe(429);
    expect(code(error)).toMatchObject({ message: 'TOO_MANY_ATTEMPTS' });
  });

  it('ne bloque que ce joueur-là', async () => {
    const check = setup({ ada: 'hash:a-secret', bob: 'hash:b-secret' });

    for (let i = 0; i < PASSWORD_CHECK_MAX_FAILURES; i += 1) {
      await check.assertCurrentPassword('ada', 'faux').catch(() => undefined);
    }

    await expect(check.assertCurrentPassword('bob', 'b-secret')).resolves.toBeUndefined();
  });

  it('remet le compte à zéro après un bon mot de passe', async () => {
    const check = setup({ ada: 'hash:secret-123' });

    for (let i = 0; i < PASSWORD_CHECK_MAX_FAILURES - 1; i += 1) {
      await check.assertCurrentPassword('ada', 'faux').catch(() => undefined);
    }
    await check.assertCurrentPassword('ada', 'secret-123');

    // De nouveau toute la marge : un échec de plus ne bloque pas.
    await expect(check.assertCurrentPassword('ada', 'faux')).rejects.toThrow('PASSWORD_INVALID');
    await expect(check.assertCurrentPassword('ada', 'secret-123')).resolves.toBeUndefined();
  });
});
