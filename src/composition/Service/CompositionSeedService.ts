import { Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ChampionEntity } from '../../champion/Database/Entity/ChampionEntity';
import { ddragonIdFromAvatar } from '../../champion/Function/universeMapper';
import { CompositionEntity } from '../Database/Entity/CompositionEntity';
import { CompositionTranslationEntity } from '../Database/Entity/CompositionTranslationEntity';
import { COMPOSITION_ROLES } from '../Enum/CompositionRoleEnum';
import { DEFAULT_COMPOSITIONS, DefaultComposition } from '../Function/defaultCompositions';

/** Insère les compositions fournies avec le site (commande `champions compositions`) ; n'écrase jamais l'existant. */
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
    const existing = new Set(
      (await repository.find({ select: { slug: true } })).map((composition) => composition.slug),
    );
    let added = 0;

    for (const [index, composition] of DEFAULT_COMPOSITIONS.entries()) {
      if (existing.has(composition.slug)) {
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
          translations: Object.entries(composition.texts).map(([locale, text]) =>
            Object.assign(new CompositionTranslationEntity(), { locale, ...text }),
          ),
        }),
      );
      added++;
    }

    log(`${added} compositions ajoutées (${DEFAULT_COMPOSITIONS.length - added} déjà présentes).`);

    return added;
  }
}
