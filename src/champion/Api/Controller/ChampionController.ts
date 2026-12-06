import { ApiTags } from '@nestjs/swagger';
import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { WinstonLogger } from '../../../logger/winston-logger';
import { Public } from '../../../user/Security/PublicDecorator';
import { DEFAULT_LOCALE } from '../../Enum/LocaleEnum';
import { ChampionManager } from '../../Manager/ChampionManager';
import { ChampionInterface } from '../../Interface/ChampionInterface';
import { LangQueryDto } from '../Dto/LangQueryDto';

/** Le catalogue des champions : public, c'est le contenu du site. `?lang=fr|en|es|it|de` (défaut `fr`). */
@ApiTags('Champion')
@Controller('champions')
export class ChampionController {
  constructor(
    protected manager: ChampionManager,
    protected readonly logger: WinstonLogger,
  ) {}

  @Public()
  @Get()
  async getCatalog(@Query() query: LangQueryDto): Promise<ChampionInterface[]> {
    return this.manager.getCatalog(query.lang ?? DEFAULT_LOCALE);
  }

  @Public()
  @Get('/:key')
  async getByKey(@Param('key', ParseIntPipe) key: number, @Query() query: LangQueryDto): Promise<ChampionInterface> {
    return this.manager.getByKey(key, query.lang ?? DEFAULT_LOCALE);
  }
}
