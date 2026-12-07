import { Column, Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { ItemInterface } from '../../Interface/ItemInterface';
import type { ItemGoldInterface } from '../../Interface/ItemInterface';
import type { ItemStatsInterface } from '../../Interface/ItemStatsInterface';
import { ItemTranslationEntity } from './ItemTranslationEntity';

/** Un objet de la Faille de l'invocateur (Data Dragon `item.json`, carte 11) ; textes dans `item_translation`. */
@Entity('item')
export class ItemEntity implements ItemInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Index('UQ_item_key', { unique: true })
  @Column({ type: 'int' })
  key?: number;

  @Column()
  image?: string;

  @Column({ type: 'jsonb' })
  gold?: ItemGoldInterface;

  @Column({ default: false })
  purchasable?: boolean;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  tags?: string[];

  @Column({ type: 'jsonb', name: 'buildsFrom', default: () => "'[]'" })
  from?: number[];

  @Column({ type: 'jsonb', name: 'buildsInto', default: () => "'[]'" })
  into?: number[];

  @Column({ type: 'jsonb', default: () => "'{}'" })
  stats?: ItemStatsInterface;

  @Column({ type: 'varchar', nullable: true })
  requiredChampion?: string | null;

  @OneToMany(() => ItemTranslationEntity, (translation) => translation.item, { cascade: true })
  translations?: ItemTranslationEntity[];
}
