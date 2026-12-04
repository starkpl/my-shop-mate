import type { ShoppingList } from '../data/types';

/**
 * The current list is the newest one (D-05). Ids are `YYYY-MM-DD`, so the greatest id by string
 * comparison is the latest date. Returns `undefined` when there are no lists.
 */
export function getCurrentListId(lists: readonly ShoppingList[]): string | undefined {
  let current: string | undefined;
  for (const list of lists) {
    if (current === undefined || list.id > current) current = list.id;
  }
  return current;
}
