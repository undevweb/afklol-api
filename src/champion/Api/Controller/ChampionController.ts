import { ApiTags } from '@nestjs/swagger';
import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { WinstonLogger } from '../../../logger/winston-logger';
import { Public } from '../../../user/Security/PublicDecorator';
import { ChampionManager } from '../../Manager/ChampionManager';
import { ChampionInterface } from '../../Interface/ChampionInterface';

/** Le catalogue des champions : public, c'est le contenu du site. */
@ApiTags('Champion')
@Controller('champions')
export class ChampionController {
  constructor(
    protected manager: ChampionManager,
    protected readonly logger: WinstonLogger,
  ) {}

  @Public()
  @Get()
  async getCatalog(): Promise<ChampionInterface[]> {
    return this.manager.getCatalog();
  }

  @Public()
  @Get('/:key')
  async getByKey(@Param('key', ParseIntPipe) key: number): Promise<ChampionInterface> {
    return this.manager.getByKey(key);
  }
}
