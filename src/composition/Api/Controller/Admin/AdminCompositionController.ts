import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, ParseUUIDPipe, Put } from '@nestjs/common';
import { RolesEnum } from '../../../../user/Enum/RolesEnum';
import { Roles } from '../../../../user/Security/RolesDecorator';
import { CompositionManager } from '../../../Manager/CompositionManager';
import { CompositionInterface } from '../../../Interface/CompositionInterface';
import { CompositionPutdto } from '../../Dto/CompositionPutdto';

@ApiTags('Composition (admin)')
@ApiBearerAuth()
@Controller('admin/compositions')
export class AdminCompositionController {
  constructor(private readonly manager: CompositionManager) {}

  @Roles(RolesEnum.ADMIN)
  @Get()
  async getList(): Promise<CompositionInterface[]> {
    return this.manager.getAdminList();
  }

  @Roles(RolesEnum.ADMIN)
  @Put('/:id')
  async put(@Param('id', ParseUUIDPipe) id: string, @Body() item: CompositionPutdto): Promise<CompositionInterface> {
    const composition = await this.manager.update(id, item);

    return { id: composition.id, slug: composition.slug, published: composition.published };
  }
}
