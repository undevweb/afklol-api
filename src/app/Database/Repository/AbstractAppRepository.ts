import { ParamPaginationParsedInterface } from '../../Interface/ParamPaginationParsedInterface';
import { DeepPartial, In } from 'typeorm';
import { PaginatedResults } from '../../Interface/PaginatedResults';

export abstract class AbstractAppRepository<T> {
  protected repository: any;

  async findAll(options: any = {}): Promise<T[]> {
    return this.repository.find(options);
  }

  async findOneById(id: string): Promise<T> {
    return this.repository.findOneBy({
      id,
    });
  }

  async findByIds(ids: string[]): Promise<T[]> {
    return this.repository.findBy({
      id: In(ids),
    });
  }

  /**
   * ex : const adventure = await this.repository.findOneWithRelations(adventureId, ['levelLists', 'levelLists.levels']);
   * @param id
   * @param relations
   */
  async findOneWithRelations(id: string, relations: string[]): Promise<T> {
    return await this.repository.findOne({
      where: { id },
      relations,
    });
  }
  async findOneWhereWithRelations(where: any, relations: string[]): Promise<T> {
    return await this.repository.findOne({
      where,
      relations,
    });
  }

  async findOneBy(query: any): Promise<T> {
    return this.repository.findOneBy(query);
  }

  async find(query: any): Promise<T[]> {
    return this.repository.find(query);
  }

  async getListPaginated(
    paramPaginationParsed: ParamPaginationParsedInterface<T>,
    relationSelects: Record<string, any[]> = {},
  ): Promise<PaginatedResults> {
    const qb = this.repository.createQueryBuilder('t');

    // --- WHERE
    const whereObj = this.buildWhere(paramPaginationParsed.filters);
    Object.entries(whereObj).forEach(([field, value]) => {
      if (value && typeof value === 'object' && '$like' in value) {
        qb.andWhere(`t.${field} ILIKE :${field}`, { [field]: value.$like });
      } else if (value && typeof value === 'object' && '$gt' in value) {
        qb.andWhere(`t.${field} > :${field}`, { [field]: value.$gt });
      } else if (value && typeof value === 'object' && '$lt' in value) {
        qb.andWhere(`t.${field} < :${field}`, { [field]: value.$lt });
      } else {
        // gestion simple = égalité
        qb.andWhere(`t.${field} = :${field}`, { [field]: value });
      }
    });

    // --- ORDER
    if (paramPaginationParsed.sort) {
      Object.entries(paramPaginationParsed.sort).forEach(([field, order]) => {
        qb.addOrderBy(`t.${field}`, order as 'ASC' | 'DESC');
      });
    }

    // --- Relations with select
    Object.entries(relationSelects).forEach(([relation, columns]) => {
      const alias = relation; // par ex: author
      qb.leftJoin(`t.${relation}`, alias);
      qb.addSelect(columns.map((col) => `${alias}.${col}`));
    });

    // --- Pagination
    if (paramPaginationParsed.rowsPerPage) {
      qb.skip((paramPaginationParsed.page - 1) * paramPaginationParsed.rowsPerPage);
      qb.take(paramPaginationParsed.rowsPerPage);
    }

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      currentPage: paramPaginationParsed.page,
    };
  }

  buildWhere(filters?: Record<string, Record<string, string>>): Record<string, any> {
    if (!filters) return {};

    const where: Record<string, any> = {};
    Object.entries(filters).forEach(([field, conditions]) => {
      if (typeof conditions === 'object' && conditions !== null && !Array.isArray(conditions)) {
        Object.entries(conditions).forEach(([operator, value]) => {
          switch (operator) {
            case 'gt':
              where[field] = { ...where[field], $gt: Number(value) }; // Requires custom query logic
              break;
            case 'lt':
              where[field] = { ...where[field], $lt: Number(value) }; // Requires custom query logic
              break;
            case 'eq':
              where[field] = value;
              break;
            case 'like':
              where[field] = { $like: `%${value}%` }; // Requires Like operator in `FindOptionsWhere`
              break;
            default:
              throw new Error(`app.repository->buildeWhere : Unsupported operator: ${operator}`);
          }
        });
      } else {
        // Si la condition est simple (filters[titre] = "a")
        where[field] = conditions;
      }
    });
    return where;
  }

  async save(item: T | T[]): Promise<T> {
    return this.repository.save(item);
  }

  merge(itemFound, item) {
    return this.repository.merge(itemFound, item);
  }

  async preload(item) {
    return this.repository.preload(item);
  }

  async delete(id: string): Promise<T> {
    return this.repository.delete(id);
  }

  async getMaxOrder(column: string = 'order'): Promise<number> {
    return (await this.repository.maximum(column)) || 0;
  }

  async getMaxOrderByParent(parentRelationIdColumn: string, parentId: string): Promise<number> {
    const { max } = (await this.repository
      .createQueryBuilder('t')
      .select('MAX(t.order)', 'max')
      .where(`t.${parentRelationIdColumn} = :parentId`, { parentId })
      .getRawOne()) || { max: 0 };
    return max;
  }

  /** Crée une instance de l'entité (non sauvegardée) à partir de valeurs partielles. */
  createEntity(entity: DeepPartial<T>): T {
    return this.repository.create(entity);
  }
}
