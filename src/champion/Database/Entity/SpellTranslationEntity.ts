import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { LocaleEnum } from '../../Enum/LocaleEnum';
import { SpellTranslationInterface } from '../../Interface/SpellTranslationInterface';
import { SpellEntity } from './SpellEntity';

/** Le nom et la description d'un sort dans une langue. */
@Entity('spell_translation')
@Index('UQ_spell_translation_spell_locale', ['spellId', 'locale'], { unique: true })
export class SpellTranslationEntity implements SpellTranslationInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column({ type: 'varchar', length: 2 })
  locale?: LocaleEnum;

  @Column()
  name?: string;

  @Column({ type: 'text' })
  description?: string;

  @Column({ type: 'uuid' })
  spellId?: string;

  @ManyToOne(() => SpellEntity, (spell) => spell.translations, { onDelete: 'CASCADE', orphanedRowAction: 'delete' })
  @JoinColumn({ name: 'spellId' })
  spell?: SpellEntity;
}
