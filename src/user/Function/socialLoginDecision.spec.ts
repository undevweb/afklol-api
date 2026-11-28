import { decideSocialLogin, EmailCandidate, normalizeEmail } from './socialLoginDecision';

const candidate = (overrides: Partial<EmailCandidate> = {}): EmailCandidate => ({
  userId: 'user-1',
  emailVerified: true,
  hasProvider: false,
  ...overrides,
});

const decide = (candidates: EmailCandidate[], overrides: { email?: string | null; verified?: boolean } = {}) =>
  decideSocialLogin({
    providerEmail: 'email' in overrides ? overrides.email : 'marie@example.com',
    providerEmailVerified: overrides.verified ?? true,
    candidates,
  });

describe('normalizeEmail', () => {
  it('ôte les espaces et la casse', () => {
    expect(normalizeEmail('  Marie@Example.COM ')).toBe('marie@example.com');
  });

  it('renvoie null sans adresse', () => {
    expect(normalizeEmail(null)).toBeNull();
    expect(normalizeEmail(undefined)).toBeNull();
    expect(normalizeEmail('   ')).toBeNull();
  });
});

describe('decideSocialLogin', () => {
  it('crée un compte avec l’adresse quand personne ne la porte', () => {
    expect(decide([])).toEqual({ action: 'create', storeEmail: true });
  });

  it('lie le compte existant dont l’adresse est confirmée', () => {
    expect(decide([candidate()])).toEqual({ action: 'link', userId: 'user-1', takeOverUnverified: false });
  });

  it('lie aussi le compte dont l’adresse n’est pas confirmée, en demandant d’en couper les accès', () => {
    expect(decide([candidate({ emailVerified: false })])).toEqual({
      action: 'link',
      userId: 'user-1',
      takeOverUnverified: true,
    });
  });

  it('ne rapproche jamais un compte quand le fournisseur ne certifie pas l’adresse', () => {
    expect(decide([candidate()], { verified: false })).toEqual({ action: 'create', storeEmail: false });
  });

  it('ne rapproche rien et ne garde aucune adresse quand le fournisseur n’en donne pas', () => {
    expect(decide([candidate()], { email: null })).toEqual({ action: 'create', storeEmail: false });
    expect(decide([candidate()], { email: undefined })).toEqual({ action: 'create', storeEmail: false });
    expect(decide([candidate()], { email: '  ' })).toEqual({ action: 'create', storeEmail: false });
  });

  it('ignore un compte qui a déjà un compte de ce fournisseur lié', () => {
    expect(decide([candidate({ hasProvider: true })])).toEqual({ action: 'create', storeEmail: true });
  });

  it('lie l’unique compte qui peut encore recevoir ce fournisseur, parmi plusieurs', () => {
    const decision = decide([candidate({ userId: 'taken', hasProvider: true }), candidate({ userId: 'free' })]);

    expect(decision).toEqual({ action: 'link', userId: 'free', takeOverUnverified: false });
  });

  it('refuse de choisir quand plusieurs comptes peuvent recevoir ce fournisseur', () => {
    expect(decide([candidate({ userId: 'a' }), candidate({ userId: 'b', emailVerified: false })])).toEqual({
      action: 'ambiguous',
    });
  });
});
