import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { LocaleEnum } from '../../../champion/Enum/LocaleEnum';
import { CompositionTranslationInterface } from '../../Interface/CompositionTranslationInterface';
import { CompositionEntity } from './CompositionEntity';

/** Les textes d'une composition dans une langue (l'index unique sert aussi d'index à la clé étrangère). */
@Entity('composition_translation')
@Index('UQ_composition_translation_composition_locale', ['compositionId', 'locale'], { unique: true })
export class CompositionTranslationEntity implements CompositionTranslationInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column({ type: 'varchar', length: 2 })
  locale?: LocaleEnum;

  @Column()
  name?: string;

  @Column({ type: 'text' })
  plan?: string;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  strengths?: string[];

  @Column({ type: 'jsonb', default: () => "'[]'" })
  weaknesses?: string[];

  @Column({ type: 'uuid' })
  compositionId?: string;

  @ManyToOne(() => CompositionEntity, (composition) => composition.translations, {
    onDelete: 'CASCADE',
    orphanedRowAction: 'delete',
  })
  @JoinColumn({ name: 'compositionId' })
  composition?: CompositionEntity;
}
