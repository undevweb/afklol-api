import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { LocaleEnum } from '../../Enum/LocaleEnum';
import { VersionInterface } from '../../Interface/VersionInterface';

/** Versions de Data Dragon déjà importées. */
@Entity('version')
export class VersionEntity implements VersionInterface {
  @PrimaryGeneratedColumn('uuid')
  id?: string;

  @Column()
  name?: string;

  /** Les langues déjà importées pour cette version : une version n'est à jour qu'avec toutes les langues. */
  @Column({ type: 'jsonb', default: () => "'[]'" })
  locales?: LocaleEnum[];

  /** Les langues dont les objets sont déjà importés pour cette version. */
  @Column({ type: 'jsonb', default: () => "'[]'" })
  itemLocales?: LocaleEnum[];

  /** Les stats de base des champions sont importées pour cette version. */
  @Column({ default: false })
  statsImported?: boolean;

  /** Les données de CommunityDragon (attaque par niveau, dégâts des sorts) sont importées pour cette version. */
  @Column({ default: false })
  communityDragonImported?: boolean;

  @CreateDateColumn()
  createdAt?: Date;
}
