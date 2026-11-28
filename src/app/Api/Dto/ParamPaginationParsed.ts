import { ParamPagination } from './ParamPagination';
import { parseSort } from '../../Function/parseSort';
import { FindOptionsOrder } from 'typeorm/find-options/FindOptionsOrder';
import { ParamPaginationParsedInterface } from '../../Interface/ParamPaginationParsedInterface';

export class ParamPaginationParsed<T> implements ParamPaginationParsedInterface<T> {
  page: number;
  rowsPerPage?: number;
  sort?: FindOptionsOrder<T>;
  filters?: Record<string, any>;

  constructor(paramPagination: ParamPagination) {
    this.page = paramPagination.page ?? 1;
    this.rowsPerPage = paramPagination.rowsPerPage;
    if (this.rowsPerPage === undefined || this.rowsPerPage > 100) {
      this.rowsPerPage = 100;
    }
    this.sort = paramPagination.sort ? parseSort<T>(paramPagination.sort) : undefined;
    this.filters = paramPagination.filters;
  }
}
