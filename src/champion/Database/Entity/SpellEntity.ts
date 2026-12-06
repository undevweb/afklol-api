import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { SpellSlotEnum } from '../../Enum/SpellSlotEnum';
import { SpellInterface } from '../../Interface/SpellInterface';
import { ChampionEntity } from './ChampionEntity';
import { SpellTranslationEntity } from './SpellTranslationEntity';

@Entity('spell')
@Index('UQ_spell_champion_slot', ['championId', 'slot'], { unique: true })
export class SpellEntity implements SpellInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column({ type: 'varchar', length: 10 })
  slot?: SpellSlotEnum;

  @Column()
  image?: string;

  @Column({ type: 'varchar', nullable: true })
  animation?: string | null;

  @OneToMany(() => SpellTranslationEntity, (translation) => translation.spell, { cascade: true })
  translations?: SpellTranslationEntity[];

  @Column({ type: 'uuid' })
  championId?: string;

  @ManyToOne(() => ChampionEntity, (champion) => champion.spells, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'championId' })
  champion?: ChampionEntity;
}
