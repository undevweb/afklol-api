import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { SkinInterface } from '../../Interface/SkinInterface';
import { ChampionEntity } from './ChampionEntity';

@Entity('skin')
export class SkinEntity implements SkinInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  /** Identifiant Riot de l'apparence. */
  @Column({ type: 'int' })
  key?: number;

  @Column()
  name?: string;

  @Column()
  splashart?: string;

  @Column({ type: 'varchar', nullable: true, default: 'https://youtu.be/3k7dtvtkJxY?t=5' })
  video?: string | null;

  @Column({ type: 'int', nullable: true, default: 1350 })
  price?: number | null;

  // PostgreSQL n'indexe pas les clés étrangères : chaque relation déclare son index.
  @Index('IDX_skin_championId')
  @Column({ type: 'uuid' })
  championId?: string;

  @ManyToOne(() => ChampionEntity, (champion) => champion.skins, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'championId' })
  champion?: ChampionEntity;
}
