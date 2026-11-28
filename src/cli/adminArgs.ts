export type AdminVerb = 'create' | 'promote' | 'demote' | 'set-password' | 'list';

export interface AdminCommand {
  verb: AdminVerb;
  /** Le nom de connexion (create) ou le compte visé (promote, demote, set-password). Absent pour `list`. */
  account?: string;
  email?: string;
  generate: boolean;
}

export const ADMIN_USAGE = `Administration des comptes (à lancer sur le serveur, jamais exposée en HTTP)

  create <connexion> [--email <adresse>] [--generate]   crée un administrateur à mot de passe
  promote <compte>                                        donne le rôle ADMIN à un compte existant
  demote <compte>                                         retire le rôle ADMIN (jamais au dernier administrateur)
  set-password <compte> [--generate]                      définit le mot de passe d'un compte
  list                                                    liste les administrateurs

<compte> : nom de connexion, e-mail, ou <fournisseur>:<identifiant> (ex. discord:123456789012345678).
Le mot de passe est demandé en saisie masquée, ou tiré au hasard et affiché une seule fois avec --generate.
En local : pnpm run admin -- <commande>. Sur le serveur : infra/scripts/admin.sh <app> <staging|prod> <commande>.`;

const VERBS: AdminVerb[] = ['create', 'promote', 'demote', 'set-password', 'list'];

/** Lit les arguments de la commande ; lève une erreur au message lisible plutôt que de deviner. */
export function parseAdminArgs(rawArgs: string[]): AdminCommand {
  // `pnpm run admin -- create ...` : selon la version, pnpm transmet ce `--` au script ; il ne veut rien dire ici.
  const args = rawArgs[0] === '--' ? rawArgs.slice(1) : rawArgs;
  const [verb, ...rest] = args;

  if (!verb || !VERBS.includes(verb as AdminVerb)) {
    throw new Error(verb ? `Commande inconnue : ${verb}` : 'Aucune commande');
  }

  const command: AdminCommand = { verb: verb as AdminVerb, generate: false };

  for (let index = 0; index < rest.length; index += 1) {
    const token = rest[index];

    if (token === '--generate') {
      command.generate = true;
    } else if (token === '--email') {
      const value = rest[index + 1];

      if (!value || value.startsWith('--')) {
        throw new Error('--email demande une adresse');
      }

      command.email = value;
      index += 1;
    } else if (token.startsWith('--')) {
      throw new Error(`Option inconnue : ${token}`);
    } else if (command.account === undefined) {
      command.account = token;
    } else {
      throw new Error(`Argument en trop : ${token}`);
    }
  }

  if (command.verb !== 'list' && !command.account) {
    throw new Error(`${command.verb} demande un compte`);
  }

  if (command.verb === 'list' && (command.account || command.email || command.generate)) {
    throw new Error('list ne prend aucun argument');
  }

  if (command.email && command.verb !== 'create') {
    throw new Error('--email ne sert qu’à create');
  }

  if (command.generate && command.verb !== 'create' && command.verb !== 'set-password') {
    throw new Error('--generate ne sert qu’à create et set-password');
  }

  return command;
}
