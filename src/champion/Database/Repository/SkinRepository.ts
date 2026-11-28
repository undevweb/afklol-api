import { Inject, Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AbstractAppRepository } from '../../../app/Database/Repository/AbstractAppRepository';
import { SkinEntity } from '../Entity/SkinEntity';

@Injectable()
export class SkinRepository extends AbstractAppRepository<SkinEntity> {
  constructor(@Inject('SKIN_REPOSITORY') protected repository: Repository<SkinEntity>) {
    super();
  }
}
