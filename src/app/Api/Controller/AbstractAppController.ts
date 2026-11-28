import { Body, Param, Request } from '@nestjs/common';
import { AppManager } from '../../Manager/AppManager';
import { WinstonLogger } from '../../../logger/winston-logger';

export abstract class AbstractAppController<T> {
  protected manager!: AppManager<T>;
  protected logger!: WinstonLogger;

  async getList(): Promise<T[]> {
    return await this.manager.getList();
  }

  async getById(@Request() req, @Param('id') id: string): Promise<T> {
    return await this.manager.getById(id);
  }

  async getBySlug(@Request() req, @Param('slug') slug: string): Promise<T> {
    return await this.manager.getBySlug(slug);
  }

  async post(@Request() req, @Body() item: T): Promise<T> {
    return await this.manager.create(item);
  }

  async put(@Request() req, @Param('id') id: string, @Body() item: T): Promise<T> {
    return await this.manager.update(id, item);
  }

  async remove(@Request() req, @Param('id') id: string): Promise<void> {
    await this.manager.remove(id);
  }
}
