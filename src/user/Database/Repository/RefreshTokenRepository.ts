import { Inject, Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { RefreshTokenEntity } from '../Entity/RefreshTokenEntity';

@Injectable()
export class RefreshTokenRepository extends AbstractAppRepository<RefreshTokenEntity> {
  constructor(@Inject('REFRESH_TOKEN_REPOSITORY') protected repository: Repository<RefreshTokenEntity>) {
    super();
  }

  async revokeAllToken(userId: string) {
    return this.repository.update({ userId, revoked: false }, { revoked: true });
  }
}
