import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { LocaleEnum } from '../../Enum/LocaleEnum';
import { ChromaTranslationInterface } from '../../Interface/ChromaTranslationInterface';
import { ChromaEntity } from './ChromaEntity';

/** Le nom d'une variante de couleur dans une langue. */
@Entity('chroma_translation')
@Index('UQ_chroma_translation_chroma_locale', ['chromaId', 'locale'], { unique: true })
export class ChromaTranslationEntity implements ChromaTranslationInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column({ type: 'varchar', length: 2 })
  locale?: LocaleEnum;

  @Column()
  name?: string;

  @Column({ type: 'uuid' })
  chromaId?: string;

  @ManyToOne(() => ChromaEntity, (chroma) => chroma.translations, {
    onDelete: 'CASCADE',
    orphanedRowAction: 'delete',
  })
  @JoinColumn({ name: 'chromaId' })
  chroma?: ChromaEntity;
}
