import { parseAdminArgs } from './adminArgs';

describe('parseAdminArgs', () => {
  it('lit une création avec e-mail et mot de passe tiré au hasard', () => {
    expect(parseAdminArgs(['create', 'marie', '--email', 'marie@example.com', '--generate'])).toEqual({
      verb: 'create',
      account: 'marie',
      email: 'marie@example.com',
      generate: true,
    });
  });

  it('lit un compte désigné par fournisseur et identifiant', () => {
    expect(parseAdminArgs(['promote', 'discord:123456789012345678'])).toEqual({
      verb: 'promote',
      account: 'discord:123456789012345678',
      generate: false,
    });
  });

  it('lit list sans argument', () => {
    expect(parseAdminArgs(['list'])).toEqual({ verb: 'list', generate: false });
    // pnpm 12 transmet le `--` de `pnpm run admin -- list` au script
    expect(parseAdminArgs(['--', 'list'])).toEqual({ verb: 'list', generate: false });
  });

  it.each([
    [[], 'Aucune commande'],
    [['supprimer', 'x'], 'Commande inconnue'],
    [['create'], 'demande un compte'],
    [['promote', 'a', 'b'], 'Argument en trop'],
    [['create', 'a', '--email'], '--email demande une adresse'],
    [['create', 'a', '--email', '--generate'], '--email demande une adresse'],
    [['create', 'a', '--password', 'x'], 'Option inconnue'],
    [['promote', 'a', '--email', 'x@y.fr'], 'ne sert qu’à create'],
    [['promote', 'a', '--generate'], 'ne sert qu’à create et set-password'],
    [['list', 'a'], 'list ne prend aucun argument'],
  ])('refuse %j', (args, message) => {
    expect(() => parseAdminArgs(args)).toThrow(message);
  });

  it('refuse un mot de passe en argument : il resterait dans l’historique et la liste des processus', () => {
    expect(() => parseAdminArgs(['create', 'marie', '--password', 'secret'])).toThrow('Option inconnue');
  });
});
