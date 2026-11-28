import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';
import { RefreshTokenInterface } from '../../Interface/RefreshTokenInterface';

@Entity('refresh_token')
export class RefreshTokenEntity implements RefreshTokenInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column()
  token?: string;

  @Column()
  userId?: string;

  @Column({ type: 'timestamp' })
  expiresAt?: Date;

  @Column({ default: false })
  revoked?: boolean;

  @CreateDateColumn()
  createdAt?: Date;
}
