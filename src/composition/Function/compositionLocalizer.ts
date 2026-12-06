import { LocaleEnum } from '../../champion/Enum/LocaleEnum';
import { pickTranslation } from '../../champion/Function/championLocalizer';
import { ChampionInterface } from '../../champion/Interface/ChampionInterface';
import { COMPOSITION_ROLES } from '../Enum/CompositionRoleEnum';
import { CompositionInterface, CompositionMemberInterface } from '../Interface/CompositionInterface';

/**
 * Aplatit les textes d'une composition dans la langue demandée (français en secours) et range ses champions dans
 * l'ordre des postes. Un champion inconnu de la base est écarté plutôt que de casser la page.
 */
export function localizeComposition(
  composition: CompositionInterface,
  champions: ChampionInterface[],
  locale: LocaleEnum,
): CompositionInterface {
  const { translations, picks, ...rest } = composition;
  const translation = pickTranslation(translations, locale);
  const members: CompositionMemberInterface[] = [];

  for (const role of COMPOSITION_ROLES) {
    const key = picks?.[role];
    const champion = key === undefined ? undefined : champions.find((candidate) => candidate.key === key);

    if (champion?.key !== undefined) {
      members.push({
        role,
        key: champion.key,
        name: pickTranslation(champion.translations, locale)?.name,
        avatar: champion.avatar,
      });
    }
  }

  return {
    ...rest,
    name: translation?.name,
    plan: translation?.plan,
    strengths: translation?.strengths ?? [],
    weaknesses: translation?.weaknesses ?? [],
    members,
  };
}
