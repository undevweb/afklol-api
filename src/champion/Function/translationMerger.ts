import { LocaleEnum } from '../Enum/LocaleEnum';

/**
 * Les traductions de l'entité avec celle de `incoming` mise à jour (ou ajoutée) : les autres langues restent
 * telles quelles, et rejouer l'import ne crée jamais de doublon (clé unique entité + langue en base).
 */
export function mergeTranslation<T extends { locale?: LocaleEnum }>(
  existing: T[] | undefined,
  incoming: T,
  create: () => T,
): T[] {
  const current = existing ?? [];
  const target = current.find((item) => item.locale === incoming.locale);

  if (target) {
    Object.assign(target, incoming);

    return current;
  }

  return [...current, Object.assign(create(), incoming)];
}
