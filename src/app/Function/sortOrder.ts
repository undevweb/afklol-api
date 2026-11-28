export function sortOrder<T extends { order?: number }>(a: T, b: T) {
  return Number(a.order) - Number(b.order);
}
