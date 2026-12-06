import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, ParseUUIDPipe, Put, Request } from '@nestjs/common';
import { WinstonLogger } from '../../../../logger/winston-logger';
import { RolesEnum } from '../../../../user/Enum/RolesEnum';
import { Roles } from '../../../../user/Security/RolesDecorator';
import { DEFAULT_LOCALE } from '../../../Enum/LocaleEnum';
import { SkinManager } from '../../../Manager/SkinManager';
import { SkinInterface } from '../../../Interface/SkinInterface';
import { SkinPutdto } from '../../Dto/SkinPutdto';

/** Les apparences d'un champion : le champion de l'adresse est toujours celui de l'apparence (sinon 404). */
@ApiTags('Skin (admin)')
@ApiBearerAuth()
@Controller('admin/champions/:championId/skins')
export class AdminSkinController {
  constructor(
    protected manager: SkinManager,
    protected readonly logger: WinstonLogger,
  ) {}

  @Roles(RolesEnum.ADMIN)
  @Get()
  async getListOfChampion(@Param('championId', ParseUUIDPipe) championId: string): Promise<SkinInterface[]> {
    return this.manager.getListOfChampionLocalized(championId, DEFAULT_LOCALE);
  }

  @Roles(RolesEnum.ADMIN)
  @Put('/:id')
  async put(
    @Request() req,
    @Param('championId', ParseUUIDPipe) championId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() item: SkinPutdto,
  ): Promise<SkinInterface> {
    await this.manager.assertOfParent(id, 'championId', championId);

    await this.manager.update(id, item);

    return this.manager.getLocalized(id, DEFAULT_LOCALE);
  }
}
