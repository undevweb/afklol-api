import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { LocaleEnum } from '../../Enum/LocaleEnum';
import { ItemTranslationInterface } from '../../Interface/ItemTranslationInterface';
import { ItemEntity } from './ItemEntity';

/** Le nom et la description d'un objet dans une langue (l'index unique sert aussi d'index à la clé étrangère). */
@Entity('item_translation')
@Index('UQ_item_translation_item_locale', ['itemId', 'locale'], { unique: true })
export class ItemTranslationEntity implements ItemTranslationInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column({ type: 'varchar', length: 2 })
  locale?: LocaleEnum;

  @Column()
  name?: string;

  @Column({ type: 'text', default: '' })
  plaintext?: string;

  @Column({ type: 'text' })
  description?: string;

  @Column({ type: 'uuid' })
  itemId?: string;

  @ManyToOne(() => ItemEntity, (item) => item.translations, { onDelete: 'CASCADE', orphanedRowAction: 'delete' })
  @JoinColumn({ name: 'itemId' })
  item?: ItemEntity;
}
