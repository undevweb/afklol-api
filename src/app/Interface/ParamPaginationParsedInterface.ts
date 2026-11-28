import { FindOptionsOrder } from 'typeorm/find-options/FindOptionsOrder';

/** Pagination demandée, une fois la requête HTTP lue : c'est ce que reçoivent les managers et les repositories. */
export interface ParamPaginationParsedInterface<T> {
  page: number;
  rowsPerPage?: number;
  sort?: FindOptionsOrder<T>;
  filters?: Record<string, any>;
}
