import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, ParseUUIDPipe, Put, Request } from '@nestjs/common';
import { WinstonLogger } from '../../../../logger/winston-logger';
import { AbstractAppController } from '../../../../app/Api/Controller/AbstractAppController';
import { RolesEnum } from '../../../../user/Enum/RolesEnum';
import { Roles } from '../../../../user/Security/RolesDecorator';
import { DEFAULT_LOCALE } from '../../../Enum/LocaleEnum';
import { ChampionManager } from '../../../Manager/ChampionManager';
import { ChampionInterface } from '../../../Interface/ChampionInterface';
import { ChampionPutdto } from '../../Dto/ChampionPutdto';

@ApiTags('Champion (admin)')
@ApiBearerAuth()
@Controller('admin/champions')
export class AdminChampionController extends AbstractAppController<ChampionInterface> {
  constructor(
    protected manager: ChampionManager,
    protected readonly logger: WinstonLogger,
  ) {
    super();
  }

  @Roles(RolesEnum.ADMIN)
  @Get()
  async getList(): Promise<ChampionInterface[]> {
    return this.manager.getListDetailed(DEFAULT_LOCALE);
  }

  @Roles(RolesEnum.ADMIN)
  @Get('/:id')
  async getById(@Request() req, @Param('id', ParseUUIDPipe) id: string): Promise<ChampionInterface> {
    return this.manager.getDetailedById(id, DEFAULT_LOCALE);
  }

  @Roles(RolesEnum.ADMIN)
  @Put('/:id')
  async put(
    @Request() req,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() item: ChampionPutdto,
  ): Promise<ChampionInterface> {
    await super.put(req, id, item);

    return this.manager.getDetailedById(id, DEFAULT_LOCALE);
  }
}
