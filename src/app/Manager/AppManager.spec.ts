import { BadRequestException } from '@nestjs/common';
import { ItemNotFoundException } from '../Api/Exception/ItemNotFoundException';
import { AbstractAppRepository } from '../Database/Repository/AbstractAppRepository';
import { AppManager } from './AppManager';

interface Step {
  id?: string;
  levelId?: string;
}

const LEVEL = '11111111-1111-4111-8111-111111111111';
const STEP = '22222222-2222-4222-8222-222222222222';

function setup() {
  const repository = {
    find: jest.fn(() => Promise.resolve([{ id: STEP, levelId: LEVEL }] as Step[])),
    findOneBy: jest.fn(() => Promise.resolve({ id: STEP, levelId: LEVEL } as Step | null)),
  };

  class StepManager extends AppManager<Step> {
    constructor() {
      super();
      this.repository = repository as unknown as AbstractAppRepository<Step>;
    }
  }

  return { manager: new StepManager(), repository };
}

describe('AppManager — éléments d’un parent', () => {
  describe('getListOfParent', () => {
    it('ne demande à la base que les éléments du parent', async () => {
      const { manager, repository } = setup();

      const items = await manager.getListOfParent('levelId', LEVEL);

      expect(repository.find).toHaveBeenCalledWith({ where: { levelId: LEVEL } });
      expect(items).toEqual([{ id: STEP, levelId: LEVEL }]);
    });

    it.each([[''], [undefined], [null]])(
      'refuse un parent vide (%p) au lieu de laisser TypeORM ignorer la condition et tout renvoyer',
      async (parentId) => {
        const { manager, repository } = setup();

        await expect(manager.getListOfParent('levelId', parentId as unknown as string)).rejects.toThrow(
          new BadRequestException('PARENT_ID_REQUIRED'),
        );
        expect(repository.find).not.toHaveBeenCalled();
      },
    );
  });

  describe('findOfParentOrThrow', () => {
    it('cherche l’élément par son identifiant ET par son parent', async () => {
      const { manager, repository } = setup();

      await expect(manager.findOfParentOrThrow(STEP, 'levelId', LEVEL)).resolves.toEqual({ id: STEP, levelId: LEVEL });

      expect(repository.findOneBy).toHaveBeenCalledWith({ id: STEP, levelId: LEVEL });
    });

    it('répond 404 quand l’élément n’existe pas ou appartient à un autre parent', async () => {
      const { manager, repository } = setup();
      repository.findOneBy.mockResolvedValue(null);

      await expect(manager.findOfParentOrThrow(STEP, 'levelId', LEVEL)).rejects.toBeInstanceOf(ItemNotFoundException);
    });

    it('refuse un parent vide sans interroger la base', async () => {
      const { manager, repository } = setup();

      await expect(manager.findOfParentOrThrow(STEP, 'levelId', '')).rejects.toBeInstanceOf(BadRequestException);
      expect(repository.findOneBy).not.toHaveBeenCalled();
    });
  });

  describe('assertOfParent', () => {
    it('vérifie l’appartenance sans charger l’élément ni ses relations', async () => {
      const { manager, repository } = setup();

      await expect(manager.assertOfParent(STEP, 'levelId', LEVEL)).resolves.toBeUndefined();

      expect(repository.find).toHaveBeenCalledWith({
        where: { id: STEP, levelId: LEVEL },
        select: { id: true },
        loadEagerRelations: false,
        take: 1,
      });
    });

    it('répond 404 quand l’élément n’est pas à ce parent', async () => {
      const { manager, repository } = setup();
      repository.find.mockResolvedValue([]);

      await expect(manager.assertOfParent(STEP, 'levelId', LEVEL)).rejects.toBeInstanceOf(ItemNotFoundException);
    });

    it('refuse un parent vide sans interroger la base', async () => {
      const { manager, repository } = setup();

      await expect(manager.assertOfParent(STEP, 'levelId', '')).rejects.toBeInstanceOf(BadRequestException);
      expect(repository.find).not.toHaveBeenCalled();
    });
  });
});
