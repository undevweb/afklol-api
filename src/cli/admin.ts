import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { RoleRepository } from '../user/Database/Repository/RoleRepository';
import { AdminAccountService, AdminAccountSummary } from '../user/Service/AdminAccountService';
import { ADMIN_USAGE, AdminCommand, parseAdminArgs } from './adminArgs';
import { ensureBaseRoles, isProductionEnvironment } from './baseRoles';
import { generatePassword, readPassword } from './passwordInput';

/**
 * La commande d'administration des comptes : créer le premier administrateur, en promouvoir ou en rétrograder un,
 * poser un mot de passe, lister. Lancée à la main, sur le serveur ou en local (voir `ADMIN_USAGE`) ; rien de tout cela
 * n'existe en HTTP. Le mot de passe est saisi en masqué ou tiré au hasard, jamais passé en argument ni écrit dans un
 * `.env`.
 *
 *   pnpm run admin -- create marie --email marie@example.com        (développement)
 *   docker compose exec api node dist/cli/admin.js create marie     (serveur : voir infra/scripts/admin.sh)
 */
function show(account: AdminAccountSummary): void {
  const email = account.email ? `${account.email}${account.emailVerified ? '' : ' (non confirmée)'}` : '—';

  console.log(`  ${account.username}`);
  console.log(`    rôles : ${account.roles.join(', ') || '—'}   connexions : ${account.providers.join(', ') || '—'}`);
  console.log(`    e-mail : ${email}`);
}

async function password(command: AdminCommand): Promise<{ value: string; generated: boolean }> {
  if (command.generate) {
    return { value: generatePassword(), generated: true };
  }

  return { value: await readPassword(), generated: false };
}

function showGenerated(value: string): void {
  console.log(`\n  mot de passe : ${value}\n  Notez-le : il ne sera plus jamais affiché.`);
}

async function run(command: AdminCommand, accounts: AdminAccountService): Promise<void> {
  switch (command.verb) {
    case 'create': {
      const pwd = await password(command);
      const account = await accounts.create(command.account!, pwd.value, command.email);

      console.log('Administrateur créé :');
      show(account);

      if (pwd.generated) {
        showGenerated(pwd.value);
      }

      return;
    }

    case 'promote': {
      const account = await accounts.promote(command.account!);

      console.log('Administrateur :');
      show(account);

      return;
    }

    case 'demote': {
      const account = await accounts.demote(command.account!);

      console.log('Compte mis à jour :');
      show(account);

      return;
    }

    case 'set-password': {
      const pwd = await password(command);
      const account = await accounts.setPassword(command.account!, pwd.value);

      console.log('Mot de passe défini :');
      show(account);

      if (pwd.generated) {
        showGenerated(pwd.value);
      }

      return;
    }

    case 'list': {
      const admins = await accounts.listAdmins();

      console.log(admins.length === 0 ? 'Aucun administrateur.' : `${admins.length} administrateur(s) :`);
      admins.forEach(show);

      return;
    }
  }
}

async function main(): Promise<void> {
  let command: AdminCommand;

  try {
    command = parseAdminArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`${(error as Error).message}\n\n${ADMIN_USAGE}`);
    process.exitCode = 2;

    return;
  }

  // Pas de comptes de test créés au passage : une variable déjà posée l'emporte sur le fichier `.env`.
  process.env.SEED_TEST_USERS = 'false';

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });

  try {
    // Hors production les tables viennent de `synchronize` et aucune migration ne crée les rôles : on les crée ici.
    const config = app.get(ConfigService);

    if (!isProductionEnvironment(config.get<string>('ENVIRONMENT'), config.get<string>('NODE_ENV'))) {
      const created = await ensureBaseRoles(app.get(RoleRepository));

      if (created.length > 0) {
        console.log(`Rôles de base créés (hors production) : ${created.join(', ')}`);
      }
    }

    await run(command, app.get(AdminAccountService));
  } catch (error) {
    console.error(`Échec : ${(error as Error).message}`);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

void main();
