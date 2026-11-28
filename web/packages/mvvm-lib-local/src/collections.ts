export const upsertById = <T extends { id: string }>(items: T[], item: T): T[] =>
  items.some(({ id }) => id === item.id)
    ? items.map((existing) => (existing.id === item.id ? item : existing))
    : [...items, item];
