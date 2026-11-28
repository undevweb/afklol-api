import { Injectable } from '@nestjs/common';
import { RefreshTokenRepository } from '../Database/Repository/RefreshTokenRepository';
import { RefreshTokenInterface } from '../Interface/RefreshTokenInterface';
import { AppManager } from '../../app/Manager/AppManager';

@Injectable()
export class RefreshTokenManager extends AppManager<RefreshTokenInterface> {
  constructor(protected repository: RefreshTokenRepository) {
    super();
  }
}
