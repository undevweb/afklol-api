import { Column, Entity, Index, OneToMany, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ChampionInterface } from '../../Interface/ChampionInterface';
import { ChampionInfoEntity } from './ChampionInfoEntity';
import { SkinEntity } from './SkinEntity';
import { SpellEntity } from './SpellEntity';

@Entity('champion')
export class ChampionEntity implements ChampionInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Index('UQ_champion_key', { unique: true })
  @Column({ type: 'int' })
  key?: number;

  @Column()
  name?: string;

  @Column()
  title?: string;

  @Column()
  avatar?: string;

  @Column({ type: 'int', nullable: true, default: 975 })
  priceRP?: number | null;

  @Column({ type: 'int', nullable: true, default: 6300 })
  pricePI?: number | null;

  @Column({ type: 'text' })
  blurb?: string;

  @Column({ type: 'text' })
  lore?: string;

  @Column({ type: 'jsonb', default: () => '\'["top", "jungle", "support"]\'' })
  lanes?: string[];

  @Column({ type: 'jsonb', default: () => "'[]'" })
  allyTips?: string[];

  @Column({ type: 'jsonb', default: () => "'[]'" })
  enemyTips?: string[];

  /** Dans la rotation gratuite de la semaine (mis à jour par `champions free`). */
  @Column({ default: false })
  free?: boolean;

  @OneToOne(() => ChampionInfoEntity, (info) => info.champion, { cascade: true })
  info?: ChampionInfoEntity;

  @OneToMany(() => SkinEntity, (skin) => skin.champion, { cascade: true })
  skins?: SkinEntity[];

  @OneToMany(() => SpellEntity, (spell) => spell.champion, { cascade: true })
  spells?: SpellEntity[];
}
