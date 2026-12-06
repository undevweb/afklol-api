import { Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { LocaleEnum } from '../../champion/Enum/LocaleEnum';
import { ChampionEntity } from '../../champion/Database/Entity/ChampionEntity';
import { ddragonIdFromAvatar } from '../../champion/Function/universeMapper';
import { CompositionEntity } from '../Database/Entity/CompositionEntity';
import { CompositionTranslationEntity } from '../Database/Entity/CompositionTranslationEntity';
import { COMPOSITION_ROLES } from '../Enum/CompositionRoleEnum';
import { DEFAULT_COMPOSITIONS, DefaultComposition } from '../Function/defaultCompositions';
import { allTextsOf } from '../Function/defaultCompositionTexts';

/**
 * Insère les compositions fournies avec le site (commande `champions compositions`). N'écrase jamais l'existant : une
 * composition déjà en base ne reçoit que les langues qui lui manquent.
 */
@Injectable()
export class CompositionSeedService {
  constructor(@Inject('DATA_SOURCE') private readonly dataSource: DataSource) {}

  /** Les clés Riot des champions d'une composition par défaut, ou une erreur si l'un manque en base. */
  static resolvePicks(
    composition: DefaultComposition,
    keysByDdragonId: Map<string, number>,
  ): NonNullable<CompositionEntity['picks']> {
    const picks: NonNullable<CompositionEntity['picks']> = {};

    for (const role of COMPOSITION_ROLES) {
      const key = keysByDdragonId.get(composition.picks[role]);

      if (key === undefined) {
        throw new Error(`Composition ${composition.slug} : champion « ${composition.picks[role]} » absent de la base.`);
      }

      picks[role] = key;
    }

    return picks;
  }

  /** Rend le nombre de compositions ajoutées (0 si tout existait déjà). */
  async seed(log: (message: string) => void = () => undefined): Promise<number> {
    const champions = await this.dataSource.getRepository(ChampionEntity).find({ select: { key: true, avatar: true } });

    if (champions.length === 0) {
      throw new Error("Aucun champion en base : lancer d'abord « champions update ».");
    }

    const keysByDdragonId = new Map(
      champions.map((champion): [string, number] => [ddragonIdFromAvatar(champion.avatar ?? ''), champion.key!]),
    );
    const repository = this.dataSource.getRepository(CompositionEntity);
    const existing = new Map(
      (await repository.find({ relations: { translations: true } })).map((composition) => [
        composition.slug,
        composition,
      ]),
    );
    let added = 0;
    let completed = 0;

    for (const [index, composition] of DEFAULT_COMPOSITIONS.entries()) {
      const current = existing.get(composition.slug);

      if (current) {
        const known = new Set((current.translations ?? []).map((translation) => translation.locale));
        const missing = Object.entries(allTextsOf(composition)).filter(([locale]) => !known.has(locale as LocaleEnum));

        if (missing.length > 0) {
          await repository.save(
            Object.assign(current, {
              translations: [
                ...(current.translations ?? []),
                ...missing.map(([locale, text]) =>
                  Object.assign(new CompositionTranslationEntity(), { locale, ...text }),
                ),
              ],
            }),
          );
          completed++;
        }

        continue;
      }

      await repository.save(
        Object.assign(new CompositionEntity(), {
          slug: composition.slug,
          kind: composition.kind,
          theme: composition.theme,
          order: index,
          published: true,
          picks: CompositionSeedService.resolvePicks(composition, keysByDdragonId),
          translations: Object.entries(allTextsOf(composition)).map(([locale, text]) =>
            Object.assign(new CompositionTranslationEntity(), { locale, ...text }),
          ),
        }),
      );
      added++;
    }

    log(
      `${added} compositions ajoutées, ${completed} complétées en langues ` +
        `(${DEFAULT_COMPOSITIONS.length - added - completed} inchangées).`,
    );

    return added;
  }
}
