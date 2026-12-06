import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { LocaleEnum } from '../../Enum/LocaleEnum';
import { SkinTranslationInterface } from '../../Interface/SkinTranslationInterface';
import { SkinEntity } from './SkinEntity';

/** Le nom d'une apparence dans une langue. */
@Entity('skin_translation')
@Index('UQ_skin_translation_skin_locale', ['skinId', 'locale'], { unique: true })
export class SkinTranslationEntity implements SkinTranslationInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column({ type: 'varchar', length: 2 })
  locale?: LocaleEnum;

  @Column()
  name?: string;

  @Column({ type: 'uuid' })
  skinId?: string;

  @ManyToOne(() => SkinEntity, (skin) => skin.translations, { onDelete: 'CASCADE', orphanedRowAction: 'delete' })
  @JoinColumn({ name: 'skinId' })
  skin?: SkinEntity;
}
