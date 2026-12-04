import type { Item } from '../data/types';

/** The comparison form of an item name: trimmed and lower-cased (D-04). Never shown to the user. */
export function normalizeItemName(name: string): string {
  return name.trim().toLowerCase();
}

/**
 * Whether an item with this name is already among `items` (R10, D-04): names match after trimming
 * and ignoring case. Checked items count too.
 */
export function isAlreadyOnList(name: string, items: readonly Pick<Item, 'name'>[]): boolean {
  const wanted = normalizeItemName(name);
  return items.some((item) => normalizeItemName(item.name) === wanted);
}
