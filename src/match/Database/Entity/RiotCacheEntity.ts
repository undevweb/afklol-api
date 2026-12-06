import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { RiotCacheInterface } from '../../Interface/RiotCacheInterface';

/** Réponses de Riot déjà lues (comptes, listes de parties, parties, timelines), par clé. */
@Entity('riot_cache')
export class RiotCacheEntity implements RiotCacheInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Index('UQ_riot_cache_key', { unique: true })
  @Column()
  key?: string;

  @Column({ type: 'jsonb' })
  payload?: unknown;

  @Index('IDX_riot_cache_expiresAt')
  @Column({ type: 'timestamptz', nullable: true })
  expiresAt?: Date | null;

  @CreateDateColumn()
  createdAt?: Date;
}
