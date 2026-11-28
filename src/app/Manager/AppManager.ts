import { BadRequestException } from '@nestjs/common';
import { AbstractAppRepository } from '../Database/Repository/AbstractAppRepository';
import { ItemNotFoundException } from '../Api/Exception/ItemNotFoundException';
import { ParamPaginationParsedInterface } from '../Interface/ParamPaginationParsedInterface';
import { PaginatedResults } from '../Interface/PaginatedResults';
import { SwitchOrderInterface } from '../Interface/SwitchOrderInterface';
import { OrderInterface } from '../Interface/OrderInterface';
import { randomUUID } from 'node:crypto';

export abstract class AppManager<T> {
  protected repository!: AbstractAppRepository<T>;

  public getList(): Promise<T[]> {
    return this.repository.findAll();
  }

  async getById(id: string): Promise<T> {
    return await this.repository.findOneById(id);
  }

  /**
   * Les éléments d'un parent, ex. les étapes d'un niveau : `getListOfParent('levelId', levelId)`.
   *
   * À utiliser pour toute route imbriquée (`/levels/:parentId/steps`) : `getList()` renvoie la table entière, quel
   * que soit le parent de l'URL. Le parent est exigé : une valeur vide serait ignorée par TypeORM, qui renverrait
   * alors tout.
   */
  async getListOfParent(parentKey: string, parentId: string): Promise<T[]> {
    this.assertParentId(parentId);

    return await this.repository.find({ where: { [parentKey]: parentId } });
  }

  /** L'élément `id` d'un parent donné ; 404 s'il n'existe pas ou appartient à un autre parent. */
  async findOfParentOrThrow(id: string, parentKey: string, parentId: string): Promise<T> {
    this.assertParentId(parentId);

    const item = await this.repository.findOneBy({ id, [parentKey]: parentId });

    this.verifyOrThrow(item);

    return item;
  }

  /**
   * Comme `findOfParentOrThrow` sans charger l'élément (ni ses relations `eager`) : pour vérifier qu'un élément est
   * bien celui du parent de l'URL avant de le traiter autrement.
   */
  async assertOfParent(id: string, parentKey: string, parentId: string): Promise<void> {
    this.assertParentId(parentId);

    const found = await this.repository.find({
      where: { id, [parentKey]: parentId },
      select: { id: true },
      loadEagerRelations: false,
      take: 1,
    });

    if (found.length === 0) {
      throw this.notFoundException();
    }
  }

  private assertParentId(parentId: string): void {
    if (typeof parentId !== 'string' || parentId === '') {
      throw new BadRequestException('PARENT_ID_REQUIRED');
    }
  }

  async findByIds(ids: string[]): Promise<T[]> {
    return await this.repository.findByIds(ids);
  }

  async findOrThrow(id: string): Promise<T> {
    const item = await this.repository.findOneById(id);

    this.verifyOrThrow(item);

    return item;
  }

  async getBySlug(slug: string): Promise<T> {
    const item = await this.repository.findOneBy({ slug });

    this.verifyOrThrow(item);

    return item;
  }

  async getListPaginated(paramPaginationParsed: ParamPaginationParsedInterface<T>): Promise<PaginatedResults> {
    return this.repository.getListPaginated(paramPaginationParsed);
  }

  async create(item: T): Promise<T> {
    return this.repository.save({ ...item });
  }

  ensureNodeIds(nodes: any[] = []) {
    return nodes.map((node) => {
      if (!node.id) {
        return {
          ...node,
          id: randomUUID(),
        };
      }

      return node;
    });
  }

  protected beforeUpdate(dto: Partial<T>): Partial<T> {
    return dto;
  }

  async update(id: string, dto: Partial<T>): Promise<T> {
    const entity = await this.repository.findOneBy({ id });

    if (!entity) throw new ItemNotFoundException();

    const normalizedDto = this.beforeUpdate(dto);

    const filteredDto = Object.fromEntries(Object.entries(normalizedDto).filter(([, value]) => value !== undefined));

    const merged = {
      ...entity,
      ...filteredDto,
    };

    return this.repository.save(merged);
  }

  async updateMany(items: T[]) {
    return this.repository.save(items);
  }

  async remove(id: string): Promise<void> {
    // 404 si l'élément n'existe pas
    await this.findOrThrow(id);
    await this.repository.delete(id);
  }

  async getMaxOrder(column: string = 'order'): Promise<number> {
    return await this.repository.getMaxOrder(column);
  }

  async switchOrder(id: string, delta: number): Promise<SwitchOrderInterface<T & OrderInterface>> {
    const itemFound = await this.repository.findOneBy({ id });

    this.verifyOrThrow(itemFound);

    if (!itemFound || !itemFound.hasOwnProperty('order')) {
      throw new Error('Order doesnt exist');
    }

    const orderedItem = itemFound as T & OrderInterface;

    if (!orderedItem.order) {
      orderedItem.order = 1;
    }

    // Find if there is another item on the place where we want to put this current item
    const itemToSwitch = (await this.repository.findOneBy({ order: orderedItem.order + delta })) as T & { id: string };

    const res: SwitchOrderInterface<T & OrderInterface> = {
      item: (await this.repository.save({ ...orderedItem, order: orderedItem.order + delta, id })) as T &
        OrderInterface,
      switchItem: null,
    };

    if (itemToSwitch) {
      res.switchItem = (await this.repository.save({
        ...itemToSwitch,
        order: orderedItem.order,
        id: itemToSwitch.id,
      })) as T & OrderInterface;
    }

    return res;
  }

  protected notFoundException(): Error {
    return new ItemNotFoundException();
  }

  verifyOrThrow(itemFound: T | null) {
    if (!itemFound) {
      throw this.notFoundException();
    }
  }
}
