import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { ChromaInterface } from '../../Interface/ChromaInterface';
import { ChromaTranslationEntity } from './ChromaTranslationEntity';
import { SkinEntity } from './SkinEntity';

/** Une variante de couleur d'un skin (Data Dragon la range parmi les skins, avec `parentSkin`). */
@Entity('chroma')
export class ChromaEntity implements ChromaInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  /** Identifiant Riot de la variante. */
  @Column({ type: 'int' })
  key?: number;

  @Column({ type: 'int' })
  num?: number;

  @OneToMany(() => ChromaTranslationEntity, (translation) => translation.chroma, { cascade: true })
  translations?: ChromaTranslationEntity[];

  @Index('IDX_chroma_skinId')
  @Column({ type: 'uuid' })
  skinId?: string;

  @ManyToOne(() => SkinEntity, (skin) => skin.chromas, { onDelete: 'CASCADE', orphanedRowAction: 'delete' })
  @JoinColumn({ name: 'skinId' })
  skin?: SkinEntity;
}
