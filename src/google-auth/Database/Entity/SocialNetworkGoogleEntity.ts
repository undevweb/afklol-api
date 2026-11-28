import { ChildEntity, Column, Index } from 'typeorm';
import { SocialNetworkGoogleInterface } from '../../Interface/SocialNetworkGoogleInterface';
import { SocialNetworkEntity } from '../../../user/Database/Entity/SocialNetworkEntity';

@ChildEntity('google')
export class SocialNetworkGoogleEntity extends SocialNetworkEntity implements SocialNetworkGoogleInterface {
  @Column({ nullable: true })
  username?: string;

  @Column({ nullable: true })
  email?: string;

  @Column({ nullable: true })
  avatar?: string;

  @Column({ nullable: true })
  accessToken?: string;
}
