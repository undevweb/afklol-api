import { ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query } from '@nestjs/common';
import { DEFAULT_LOCALE } from '../../../champion/Enum/LocaleEnum';
import { Public } from '../../../user/Security/PublicDecorator';
import { CompositionManager } from '../../Manager/CompositionManager';
import { CompositionInterface } from '../../Interface/CompositionInterface';
import { CompositionQueryDto } from '../Dto/CompositionQueryDto';

/** Les compositions amusantes : publiques (contenu du site). `?lang=` (défaut `fr`), `?theme=noxus|yordle...`. */
@ApiTags('Composition')
@Controller('compositions')
export class CompositionController {
  constructor(private readonly manager: CompositionManager) {}

  @Public()
  @Get()
  async getList(@Query() query: CompositionQueryDto): Promise<CompositionInterface[]> {
    return this.manager.getPublic(query.lang ?? DEFAULT_LOCALE, query.theme);
  }
}
