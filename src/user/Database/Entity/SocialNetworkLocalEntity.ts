import { SocialNetworkEntity } from './SocialNetworkEntity';
import { ChildEntity, Column, Index } from 'typeorm';
import { Exclude } from 'class-transformer';
import { SocialNetworkLocalInterface } from '../../Interface/SocialNetworkLocalInterface';

@ChildEntity('local')
export class SocialNetworkLocalEntity extends SocialNetworkEntity implements SocialNetworkLocalInterface {
  @Column()
  @Index()
  username?: string;

  @Exclude()
  @Column()
  password?: string;

  @Column({ nullable: true })
  email?: string;
}
