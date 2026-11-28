import { FindOptionsOrder } from 'typeorm/find-options/FindOptionsOrder';

export function parseSort<T>(sort: string): FindOptionsOrder<T> {
  if (!sort) return {};

  const order: FindOptionsOrder<T> = {};
  sort.split(',').forEach((field) => {
    const key = field.startsWith('-') ? field.substring(1) : field;
    order[key] = field.startsWith('-') ? 'DESC' : 'ASC';
  });

  return order;
}
