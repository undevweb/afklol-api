import { Injectable } from '@nestjs/common';
import { AppManager } from '../../app/Manager/AppManager';
import { SkinRepository } from '../Database/Repository/SkinRepository';
import { SkinInterface } from '../Interface/SkinInterface';

@Injectable()
export class SkinManager extends AppManager<SkinInterface> {
  constructor(protected repository: SkinRepository) {
    super();
  }
}
