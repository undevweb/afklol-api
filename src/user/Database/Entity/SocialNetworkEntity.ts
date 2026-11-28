import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  TableInheritance,
  Unique,
} from 'typeorm';
import { UserEntity } from './UserEntity';
import { SocialNetworkInterface } from '../../Interface/SocialNetworkInterface';

@Entity('social_network')
@TableInheritance({ column: { type: 'varchar', name: 'provider' } })
@Unique('UQ_USER_SOCIAL_NETWORK', ['userId', 'provider'])
export abstract class SocialNetworkEntity implements SocialNetworkInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column()
  provider?: string;

  @Column()
  providerId?: string;

  @Column({ nullable: true })
  userId?: string;

  @ManyToOne(() => UserEntity, (user) => user.socialNetworks, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId' })
  user?: UserEntity;

  @CreateDateColumn()
  createdAt?: Date;
}
