export function parseSortString(sort: string): {
  key: string;
  direction: 'ASC' | 'DESC';
} {
  return sort.startsWith('-')
    ? {
        key: sort.substring(1),
        direction: 'DESC',
      }
    : {
        key: sort,
        direction: 'ASC',
      };
}
