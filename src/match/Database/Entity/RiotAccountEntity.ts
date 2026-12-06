import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { RiotAccountRecordInterface } from '../../Interface/RiotAccountRecordInterface';

/** Les comptes Riot déjà trouvés (pseudo, tag, serveur, icône, niveau) : alimente l'autocomplétion de la recherche. */
@Entity('riot_account')
export class RiotAccountEntity implements RiotAccountRecordInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Index('UQ_riot_account_puuid', { unique: true })
  @Column()
  puuid?: string;

  @Column()
  gameName?: string;

  @Column()
  tagLine?: string;

  @Index('IDX_riot_account_nameKey')
  @Column()
  nameKey?: string;

  @Column()
  platform?: string;

  @Column({ type: 'int', nullable: true })
  profileIconId?: number | null;

  @Column({ type: 'int', nullable: true })
  summonerLevel?: number | null;

  @Column({ type: 'timestamptz', nullable: true })
  profileFetchedAt?: Date | null;

  @Index('IDX_riot_account_lastSeenAt')
  @Column({ type: 'timestamptz' })
  lastSeenAt?: Date;

  @CreateDateColumn()
  createdAt?: Date;
}
