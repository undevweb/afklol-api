import { Column, Entity, Index, JoinColumn, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ChampionInfoInterface } from '../../Interface/ChampionInfoInterface';
import { ChampionEntity } from './ChampionEntity';

@Entity('champion_info')
export class ChampionInfoEntity implements ChampionInfoInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column({ type: 'int' })
  attack?: number;

  @Column({ type: 'int' })
  defense?: number;

  @Column({ type: 'int' })
  magic?: number;

  @Column({ type: 'int' })
  difficulty?: number;

  @Index('IDX_champion_info_championId', { unique: true })
  @Column({ type: 'uuid' })
  championId?: string;

  @OneToOne(() => ChampionEntity, (champion) => champion.info, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'championId' })
  champion?: ChampionEntity;
}
