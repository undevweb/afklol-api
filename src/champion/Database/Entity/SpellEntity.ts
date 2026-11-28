import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { SpellSlotEnum } from '../../Enum/SpellSlotEnum';
import { SpellInterface } from '../../Interface/SpellInterface';
import { ChampionEntity } from './ChampionEntity';

@Entity('spell')
@Index('UQ_spell_champion_slot', ['championId', 'slot'], { unique: true })
export class SpellEntity implements SpellInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column({ type: 'varchar', length: 10 })
  slot?: SpellSlotEnum;

  @Column()
  name?: string;

  @Column({ type: 'text' })
  description?: string;

  @Column()
  image?: string;

  @Column({ type: 'varchar', nullable: true })
  animation?: string | null;

  @Column({ type: 'uuid' })
  championId?: string;

  @ManyToOne(() => ChampionEntity, (champion) => champion.spells, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'championId' })
  champion?: ChampionEntity;
}
