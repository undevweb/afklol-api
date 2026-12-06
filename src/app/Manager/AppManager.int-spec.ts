import { BadRequestException } from '@nestjs/common';
import { createTestSchema, TestSchema } from '../../../test/helpers/pgTestSchema';
import { ChampionEntity } from '../../champion/Database/Entity/ChampionEntity';
import { SkinEntity } from '../../champion/Database/Entity/SkinEntity';
import { SkinRepository } from '../../champion/Database/Repository/SkinRepository';
import { ItemNotFoundException } from '../Api/Exception/ItemNotFoundException';
import { AppManager } from './AppManager';

/** Un gestionnaire d'apparences minimal : on teste ici les requêtes génériques sur un vrai Postgres. */
class SkinTestManager extends AppManager<SkinEntity> {
  constructor(repository: SkinRepository) {
    super();
    this.repository = repository;
  }
}

describe('AppManager — éléments d’un parent (Postgres réel)', () => {
  let db: TestSchema;
  let manager: SkinTestManager;
  let championA: ChampionEntity;
  let championB: ChampionEntity;
  let skinsOfA: SkinEntity[];
  let skinOfB: SkinEntity;

  beforeAll(async () => {
    db = await createTestSchema();
    manager = new SkinTestManager(new SkinRepository(db.dataSource.getRepository(SkinEntity)));

    const em = db.dataSource.manager;
    const champion = (key: number, name: string) => em.save(ChampionEntity, { key, avatar: `a-${name}` });
    const skin = (championId: string, key: number, name: string) => ({
      championId,
      key,
      num: key,
      splashart: `s-${name}`,
    });

    championA = await champion(1, 'A');
    championB = await champion(2, 'B');
    skinsOfA = await em.save(SkinEntity, [skin(championA.id!, 1, 'a1'), skin(championA.id!, 2, 'a2')]);
    skinOfB = await em.save(SkinEntity, skin(championB.id!, 3, 'b1'));
  }, 120_000);

  afterAll(async () => {
    await db?.drop();
  });

  it('getList() renvoie toute la table : c’est le piège des routes imbriquées', async () => {
    expect(await manager.getList()).toHaveLength(3);
  });

  it('getListOfParent ne renvoie que les éléments du parent', async () => {
    const ofA = await manager.getListOfParent('championId', championA.id!);
    const ofB = await manager.getListOfParent('championId', championB.id!);

    expect(ofA.map((r) => r.id).sort()).toEqual(skinsOfA.map((r) => r.id).sort());
    expect(ofB.map((r) => r.id)).toEqual([skinOfB.id]);
  });

  it('getListOfParent renvoie une liste vide pour un parent qui n’existe pas', async () => {
    expect(await manager.getListOfParent('championId', '00000000-0000-4000-8000-000000000000')).toEqual([]);
  });

  it('getListOfParent ne renvoie jamais la table entière quand le parent est absent', async () => {
    await expect(manager.getListOfParent('championId', undefined as unknown as string)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('findOfParentOrThrow trouve l’élément dans son parent', async () => {
    const found = await manager.findOfParentOrThrow(skinsOfA[0].id!, 'championId', championA.id!);

    expect(found.id).toBe(skinsOfA[0].id);
  });

  it('findOfParentOrThrow répond 404 pour un élément d’un autre parent', async () => {
    await expect(manager.findOfParentOrThrow(skinOfB.id!, 'championId', championA.id!)).rejects.toBeInstanceOf(
      ItemNotFoundException,
    );
  });

  it('assertOfParent accepte l’élément de son parent et refuse celui d’un autre', async () => {
    await expect(manager.assertOfParent(skinsOfA[1].id!, 'championId', championA.id!)).resolves.toBeUndefined();
    await expect(manager.assertOfParent(skinsOfA[1].id!, 'championId', championB.id!)).rejects.toBeInstanceOf(
      ItemNotFoundException,
    );
    await expect(
      manager.assertOfParent('00000000-0000-4000-8000-000000000000', 'championId', championA.id!),
    ).rejects.toBeInstanceOf(ItemNotFoundException);
  });
});
