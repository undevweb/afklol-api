import { BadRequestException, Injectable } from '@nestjs/common';
import { ItemNotFoundException } from '../../app/Api/Exception/ItemNotFoundException';
import { ChampionRepository } from '../../champion/Database/Repository/ChampionRepository';
import { DEFAULT_LOCALE, LocaleEnum } from '../../champion/Enum/LocaleEnum';
import { localesToLoad } from '../../champion/Function/championLocalizer';
import { ChampionEntity } from '../../champion/Database/Entity/ChampionEntity';
import { CompositionEntity } from '../Database/Entity/CompositionEntity';
import { CompositionTranslationEntity } from '../Database/Entity/CompositionTranslationEntity';
import { CompositionRepository } from '../Database/Repository/CompositionRepository';
import { localizeComposition } from '../Function/compositionLocalizer';
import { picksErrors } from '../Function/validatePicks';
import { CompositionInterface, CompositionUpdateInterface } from '../Interface/CompositionInterface';

@Injectable()
export class CompositionManager {
  constructor(
    private readonly repository: CompositionRepository,
    private readonly championRepository: ChampionRepository,
  ) {}

  /** Les compositions publiées (filtrables par région ou peuple), prêtes à afficher dans la langue demandée. */
  async getPublic(locale: LocaleEnum, theme?: string): Promise<CompositionInterface[]> {
    const compositions = await this.repository.findAllWithTexts(localesToLoad(locale), true);

    return this.localize(
      compositions.filter((composition) => !theme || composition.theme === theme),
      locale,
    );
  }

  /** Toutes les compositions, publiées ou non (administration). */
  async getAdminList(): Promise<CompositionInterface[]> {
    const compositions = await this.repository.findAllWithTexts([DEFAULT_LOCALE], false);

    return (await this.localize(compositions, DEFAULT_LOCALE)).map((localized, index) => ({
      ...localized,
      picks: compositions[index].picks,
      published: compositions[index].published,
    }));
  }

  async update(id: string, dto: CompositionUpdateInterface): Promise<CompositionEntity> {
    const composition = await this.repository.findOneWithAllTexts(id);

    if (!composition) {
      throw new ItemNotFoundException();
    }

    if (dto.picks !== undefined) {
      await this.assertPicks(dto.picks);
      composition.picks = dto.picks;
    }

    if (dto.published !== undefined) {
      composition.published = dto.published;
    }

    if (dto.order !== undefined) {
      composition.order = dto.order;
    }

    for (const text of dto.translations ?? []) {
      const target =
        composition.translations?.find((item) => item.locale === text.locale) ?? new CompositionTranslationEntity();

      Object.assign(target, text);
      composition.translations = [...(composition.translations ?? []).filter((item) => item !== target), target];
    }

    return this.repository.save(composition);
  }

  /** Refuse un choix qui n'a pas la bonne forme ou qui cite un champion absent de la base. */
  private async assertPicks(picks: CompositionInterface['picks']): Promise<void> {
    const shape = picksErrors(picks);

    if (shape.length > 0) {
      throw new BadRequestException(shape[0]);
    }

    const keys = Object.values(picks ?? {});
    const known = new Set(
      (await this.championRepository.findByKeysWithNames(keys, [DEFAULT_LOCALE])).map((c) => c.key),
    );
    const errors = picksErrors(picks, known as Set<number>);

    if (errors.length > 0) {
      throw new BadRequestException(errors[0]);
    }
  }

  private async localize(compositions: CompositionEntity[], locale: LocaleEnum): Promise<CompositionInterface[]> {
    const keys = [...new Set(compositions.flatMap((composition) => Object.values(composition.picks ?? {})))];
    const champions: ChampionEntity[] =
      keys.length > 0 ? await this.championRepository.findByKeysWithNames(keys, localesToLoad(locale)) : [];

    return compositions.map((composition) => localizeComposition(composition, champions, locale));
  }
}
