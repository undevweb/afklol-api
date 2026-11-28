import { RolesEnum } from '../user/Enum/RolesEnum';
import { ensureBaseRoles, isProductionEnvironment } from './baseRoles';

describe('isProductionEnvironment', () => {
  it.each([
    ['production', undefined, true],
    [undefined, 'production', true],
    ['production', 'production', true],
    ['staging', 'production', true],
    ['dev', undefined, false],
    ['local', 'development', false],
    [undefined, undefined, false],
  ])('ENVIRONMENT=%s NODE_ENV=%s -> %s', (environment, nodeEnv, expected) => {
    expect(isProductionEnvironment(environment, nodeEnv)).toBe(expected);
  });
});

describe('ensureBaseRoles', () => {
  const fakeRepository = (existing: string[]) => {
    const rows = existing.map((label) => ({ label }));

    return {
      rows,
      findByLabels: jest.fn((labels: string[]) => Promise.resolve(rows.filter((row) => labels.includes(row.label)))),
      createEntity: jest.fn((entity: { label: string }) => entity),
      save: jest.fn((entity: { label: string }) => {
        rows.push(entity);

        return Promise.resolve(entity);
      }),
    };
  };

  it('crée tous les rôles de base sur une base neuve', async () => {
    const repository = fakeRepository([]);

    const created = await ensureBaseRoles(repository);

    expect(created.sort()).toEqual(Object.values(RolesEnum).sort());
    expect(repository.rows.map((row) => row.label).sort()).toEqual(Object.values(RolesEnum).sort());
  });

  it('ne crée que ceux qui manquent', async () => {
    const repository = fakeRepository([RolesEnum.MEMBER, RolesEnum.ADMIN]);

    const created = await ensureBaseRoles(repository);

    // Les rôles de base sont ceux de `RolesEnum` du projet (certains en ont plus que les quatre du kit).
    const missing = Object.values(RolesEnum).filter((label) => label !== RolesEnum.MEMBER && label !== RolesEnum.ADMIN);

    expect(created.sort()).toEqual(missing.sort());
    expect(repository.save).toHaveBeenCalledTimes(missing.length);
  });

  it('ne fait rien quand tout est là (rejouable)', async () => {
    const repository = fakeRepository(Object.values(RolesEnum));

    expect(await ensureBaseRoles(repository)).toEqual([]);
    expect(repository.save).not.toHaveBeenCalled();
  });
});
