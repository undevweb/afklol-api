import { Entity, PrimaryGeneratedColumn, Column, ManyToMany } from 'typeorm';
import { RoleInterface } from '../../Interface/RoleInterface';
import { UserEntity } from './UserEntity';

@Entity('role')
export class RoleEntity implements RoleInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column()
  label?: string;

  @ManyToMany((type) => UserEntity, (user) => user.roles, {
    // onDelete: 'CASCADE',
    // onUpdate: 'CASCADE'
  })
  users?: UserEntity[];
}
