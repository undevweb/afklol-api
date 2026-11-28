import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { VersionInterface } from '../../Interface/VersionInterface';

/** Versions de Data Dragon déjà importées. */
@Entity('version')
export class VersionEntity implements VersionInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column()
  name?: string;

  @CreateDateColumn()
  createdAt?: Date;
}
