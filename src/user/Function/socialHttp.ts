import { BadGatewayException, BadRequestException } from '@nestjs/common';

/** Au-delà, un fournisseur qui ne répond pas ne doit pas bloquer la connexion du joueur indéfiniment. */
export const SOCIAL_HTTP_TIMEOUT_MS = 10_000;

async function call(url: string, init: RequestInit): Promise<{ ok: boolean; body: unknown }> {
  let response: Response;

  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(SOCIAL_HTTP_TIMEOUT_MS) });
  } catch {
    // Réseau coupé, délai dépassé : rien n'est venu du fournisseur.
    throw new BadGatewayException('SOCIAL_PROVIDER_UNAVAILABLE');
  }

  let body: unknown = null;

  try {
    body = await response.json();
  } catch {
    // Une réponse sans corps lisible est traitée comme un refus ou une panne selon son statut, juste en dessous.
  }

  return { ok: response.ok, body };
}

/**
 * Envoie un formulaire (échange du code contre un jeton). Un refus du fournisseur (code périmé, déjà utilisé, mauvais
 * identifiants) est une erreur de la demande ; une panne est une erreur du fournisseur. Le corps de sa réponse n'est
 * jamais repris dans l'erreur : il peut contenir des éléments secrets.
 */
export async function postForm(
  url: string,
  fields: Record<string, string>,
  headers: Record<string, string> = {},
): Promise<Record<string, unknown>> {
  const { ok, body } = await call(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json', ...headers },
    body: new URLSearchParams(fields).toString(),
  });

  if (!ok || !body || typeof body !== 'object') {
    throw new BadRequestException('SOCIAL_CODE_REJECTED');
  }

  return body as Record<string, unknown>;
}

/** Lit une ressource du fournisseur avec le jeton reçu (profil de la personne qui se connecte). */
export async function getJson(url: string, accessToken: string): Promise<Record<string, unknown>> {
  const { ok, body } = await call(url, { method: 'GET', headers: { Authorization: `Bearer ${accessToken}` } });

  if (!ok || !body || typeof body !== 'object') {
    throw new BadGatewayException('SOCIAL_PROVIDER_UNAVAILABLE');
  }

  return body as Record<string, unknown>;
}

/** Une valeur texte non vide d'une réponse, ou `undefined`. */
export function text(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

/** Une valeur texte ou numérique d'une réponse, rendue en texte (un identifiant arrive en texte ou en nombre). */
export function identifier(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);

  return text(value);
}
