import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { WinstonLogger } from '../../../logger/winston-logger';
import { Public } from '../../../user/Security/PublicDecorator';
import { DEFAULT_LOCALE } from '../../Enum/LocaleEnum';
import { ItemInterface } from '../../Interface/ItemInterface';
import { ItemManager } from '../../Manager/ItemManager';
import { LangQueryDto } from '../Dto/LangQueryDto';

/** Les objets de la Faille de l'invocateur : public. `?lang=fr|en|es|it|de` (défaut `fr`). */
@ApiTags('Item')
@Controller('items')
export class ItemController {
  constructor(
    protected manager: ItemManager,
    protected readonly logger: WinstonLogger,
  ) {}

  @Public()
  @Get()
  async getCatalog(@Query() query: LangQueryDto): Promise<ItemInterface[]> {
    return this.manager.getCatalog(query.lang ?? DEFAULT_LOCALE);
  }
}
