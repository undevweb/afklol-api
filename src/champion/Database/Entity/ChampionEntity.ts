import { Column, Entity, Index, OneToMany, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ChampionInterface } from '../../Interface/ChampionInterface';
import { ChampionStatsInterface } from '../../Interface/ChampionStatsInterface';
import { ChampionInfoEntity } from './ChampionInfoEntity';
import { SkinEntity } from './SkinEntity';
import { ChampionTranslationEntity } from './ChampionTranslationEntity';
import { SpellEntity } from './SpellEntity';

@Entity('champion')
export class ChampionEntity implements ChampionInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Index('UQ_champion_key', { unique: true })
  @Column({ type: 'int' })
  key?: number;

  @Column()
  avatar?: string;

  @Column({ type: 'int', nullable: true, default: 975 })
  priceRP?: number | null;

  @Column({ type: 'int', nullable: true, default: 6300 })
  pricePI?: number | null;

  @Column({ type: 'jsonb', default: () => '\'["top", "jungle", "support"]\'' })
  lanes?: string[];

  /** Régions de Runeterra (page Univers : `noxus`, `ionia`...), `[]` si sans région. Voir `champions universe`. */
  @Column({ type: 'jsonb', default: () => "'[]'" })
  regions?: string[];

  /** Peuples (`yordle`, `vastaya`, `darkin`). */
  @Column({ type: 'jsonb', default: () => "'[]'" })
  races?: string[];

  /** Classes de la page Univers (`mage`, `assassin`, `tank`...). */
  @Column({ type: 'jsonb', default: () => "'[]'" })
  classes?: string[];

  /** Stats de base de Data Dragon (identiques dans toutes les langues), `null` avant leur import. */
  @Column({ type: 'jsonb', nullable: true })
  stats?: ChampionStatsInterface | null;

  /** Dans la rotation gratuite de la semaine (mis à jour par `champions free`). */
  @Column({ default: false })
  free?: boolean;

  /** Les textes (nom, titre, histoire, conseils), une ligne par langue. */
  @OneToMany(() => ChampionTranslationEntity, (translation) => translation.champion, { cascade: true })
  translations?: ChampionTranslationEntity[];

  @OneToOne(() => ChampionInfoEntity, (info) => info.champion, { cascade: true })
  info?: ChampionInfoEntity;

  @OneToMany(() => SkinEntity, (skin) => skin.champion, { cascade: true })
  skins?: SkinEntity[];

  @OneToMany(() => SpellEntity, (spell) => spell.champion, { cascade: true })
  spells?: SpellEntity[];
}
