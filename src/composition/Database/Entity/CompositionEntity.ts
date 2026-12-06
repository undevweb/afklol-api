import { Column, Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { CompositionKindEnum, CompositionRoleEnum } from '../../Enum/CompositionRoleEnum';
import { CompositionInterface } from '../../Interface/CompositionInterface';
import { CompositionTranslationEntity } from './CompositionTranslationEntity';

/** Une équipe thématique de cinq champions ; les textes sont dans `composition_translation`. */
@Entity('composition')
export class CompositionEntity implements CompositionInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Index('UQ_composition_slug', { unique: true })
  @Column({ type: 'varchar', length: 60 })
  slug?: string;

  @Column({ type: 'varchar', length: 10 })
  kind?: CompositionKindEnum;

  @Column({ type: 'varchar', length: 40 })
  theme?: string;

  @Column({ type: 'int', default: 0 })
  order?: number;

  @Column({ default: true })
  published?: boolean;

  /** `{ top: 86, jungle: 64, ... }` : clés Riot des champions. */
  @Column({ type: 'jsonb', default: () => "'{}'" })
  picks?: Partial<Record<CompositionRoleEnum, number>>;

  @OneToMany(() => CompositionTranslationEntity, (translation) => translation.composition, { cascade: true })
  translations?: CompositionTranslationEntity[];
}
