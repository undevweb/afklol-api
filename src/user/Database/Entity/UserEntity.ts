import { Entity, PrimaryGeneratedColumn, Column, Index, ManyToMany, JoinTable, OneToMany } from 'typeorm';
import { Exclude } from 'class-transformer';
import { UserInterface } from '../../Interface/UserInterface';
import { RoleEntity } from './RoleEntity';
import { SocialNetworkEntity } from './SocialNetworkEntity';

@Entity('user')
export class UserEntity implements UserInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column()
  displayName?: string;

  @Column()
  discriminator?: string;

  // For chat / authentification (ex: Max#2140)
  @Column({ unique: true })
  username?: string;

  // For urls (ex: /user/max-2140)
  @Column({ unique: true })
  slug?: string;

  @Column({ nullable: true })
  avatar?: string;

  @Column({ nullable: true })
  email?: string;

  @Column({ default: false })
  emailVerified?: boolean;

  @Exclude()
  @Column({ type: 'varchar', nullable: true })
  emailVerificationToken?: string | null;

  @Exclude()
  @Column({ type: 'varchar', nullable: true })
  passwordResetToken?: string | null;

  @Exclude()
  @Column({ type: 'timestamptz', nullable: true })
  passwordResetTokenExpiresAt?: Date | null;

  @Column('simple-json', { nullable: true })
  preferences?: any;

  @ManyToMany(() => RoleEntity, (role) => role.users, {
    cascade: true,
    eager: true,
  })
  @JoinTable()
  roles?: RoleEntity[];

  @OneToMany(() => SocialNetworkEntity, (social) => social.user, {
    cascade: ['insert', 'update'],
  })
  socialNetworks?: SocialNetworkEntity[];
}
