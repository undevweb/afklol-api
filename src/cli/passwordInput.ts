import { randomBytes } from 'crypto';

/** Un mot de passe au hasard (24 caractères) pour `--generate` : affiché une seule fois, jamais enregistré. */
export function generatePassword(): string {
  return randomBytes(18).toString('base64url');
}

/** Saisie masquée sur le terminal : rien ne s'affiche, rien ne reste dans l'historique du shell. */
function promptHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    let value = '';

    process.stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === '\r' || char === '\n' || char === '\u0004') {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          resolve(value);

          return;
        }

        if (char === '\u0003') {
          stdin.setRawMode(false);
          process.stdout.write('\n');
          process.exit(130);
        }

        if (char === '\u007f' || char === '\b') {
          value = value.slice(0, -1);
        } else {
          value += char;
        }
      }
    };

    stdin.on('data', onData);
  });
}

async function readFirstLine(): Promise<string> {
  const chunks: Buffer[] = [];

  for await (const chunk of process.stdin) {
    chunks.push(Buffer.from(chunk));
  }

  return Buffer.concat(chunks).toString('utf8').split(/\r?\n/)[0] ?? '';
}

/**
 * Le mot de passe voulu : saisi deux fois sur un terminal, ou lu sur l'entrée standard quand elle est redirigée
 * (`echo ... | pnpm run admin -- create marie`). Jamais passé en argument de la commande.
 */
export async function readPassword(): Promise<string> {
  if (!process.stdin.isTTY) {
    return await readFirstLine();
  }

  const first = await promptHidden('Mot de passe : ');
  const second = await promptHidden('Encore une fois : ');

  if (first !== second) {
    throw new Error('Les deux saisies ne correspondent pas');
  }

  return first;
}
