import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { SkinInterface } from '../../Interface/SkinInterface';
import { ChampionEntity } from './ChampionEntity';
import { ChromaEntity } from './ChromaEntity';
import { SkinTranslationEntity } from './SkinTranslationEntity';

@Entity('skin')
export class SkinEntity implements SkinInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  /** Identifiant Riot de l'apparence. */
  @Column({ type: 'int' })
  key?: number;

  @Column({ type: 'int', default: 0 })
  num?: number;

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

  @ManyToOne(() => ChampionEntity, (champion) => champion.skins, { onDelete: 'CASCADE', orphanedRowAction: 'delete' })
  @JoinColumn({ name: 'championId' })
  champion?: ChampionEntity;

  @OneToMany(() => SkinTranslationEntity, (translation) => translation.skin, { cascade: true })
  translations?: SkinTranslationEntity[];

  @OneToMany(() => ChromaEntity, (chroma) => chroma.skin, { cascade: true })
  chromas?: ChromaEntity[];
}
