import { ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, Post, Put, Request } from '@nestjs/common';
import { WinstonLogger } from '../../../logger/winston-logger';
import { AbstractAppController } from '../../../app/Api/Controller/AbstractAppController';
import { RoleManager } from '../../Manager/RoleManager';
import { RoleInterface } from '../../Interface/RoleInterface';
import { RolePostdto } from '../Dto/RolePostdto';
import { RolePutdto } from '../Dto/RolePutdto';
import { Roles } from '../../Security/RolesDecorator';
import { RolesEnum } from '../../Enum/RolesEnum';

@ApiTags('Role')
@Roles(RolesEnum.ADMIN)
@Controller('role')
export class RoleController extends AbstractAppController<RoleInterface> {
  constructor(
    protected manager: RoleManager,
    protected readonly logger: WinstonLogger,
  ) {
    super();
  }

  @Get()
  async getList() {
    return super.getList();
  }

  @Get('/:id')
  async getById(@Request() req, @Param('id') id: string): Promise<RoleInterface> {
    return super.getById(req, id);
  }

  @Post()
  async post(@Request() req, @Body() itemPostDto: RolePostdto): Promise<RoleInterface> {
    return await super.post(req, itemPostDto);
  }

  @Put('/:id')
  async put(@Request() req, @Param('id') id: string, @Body() item: RolePutdto): Promise<RoleInterface> {
    return super.put(req, id, item);
  }

  @Delete('/:id')
  async remove(@Request() req, @Param('id') id: string): Promise<void> {
    await super.remove(req, id);
  }
}
