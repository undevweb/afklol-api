import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { LocaleEnum } from '../../Enum/LocaleEnum';
import { ChampionTranslationInterface } from '../../Interface/ChampionTranslationInterface';
import { ChampionEntity } from './ChampionEntity';

/** Les textes d'un champion dans une langue (l'index unique sert aussi d'index à la clé étrangère). */
@Entity('champion_translation')
@Index('UQ_champion_translation_champion_locale', ['championId', 'locale'], { unique: true })
export class ChampionTranslationEntity implements ChampionTranslationInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column({ type: 'varchar', length: 2 })
  locale?: LocaleEnum;

  @Column()
  name?: string;

  @Column()
  title?: string;

  @Column({ type: 'text' })
  blurb?: string;

  @Column({ type: 'text' })
  lore?: string;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  allyTips?: string[];

  @Column({ type: 'jsonb', default: () => "'[]'" })
  enemyTips?: string[];

  @Column({ type: 'uuid' })
  championId?: string;

  @ManyToOne(() => ChampionEntity, (champion) => champion.translations, {
    onDelete: 'CASCADE',
    orphanedRowAction: 'delete',
  })
  @JoinColumn({ name: 'championId' })
  champion?: ChampionEntity;
}
