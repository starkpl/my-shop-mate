import type { Item, ListSummary, ShoppingList } from '../data/types';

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

/** Every list, newest first, with how many items it has and how many are checked (R4). */
export function summarizeLists(
  lists: readonly ShoppingList[],
  items: readonly Item[],
): ListSummary[] {
  const counts = new Map<string, { itemCount: number; checkedCount: number }>();
  for (const item of items) {
    const count = counts.get(item.listId) ?? { itemCount: 0, checkedCount: 0 };
    count.itemCount += 1;
    if (item.checked) count.checkedCount += 1;
    counts.set(item.listId, count);
  }
  return lists
    .map((list) => ({ id: list.id, ...(counts.get(list.id) ?? { itemCount: 0, checkedCount: 0 }) }))
    .sort((a, b) => b.id.localeCompare(a.id));
}

/** A list's counts as one line, e.g. "6 items · 2 in the basket" or "4 items · all in the basket". */
export function formatListMeta(itemCount: number, checkedCount: number): string {
  if (itemCount === 0) return 'No items';
  const items = itemCount === 1 ? '1 item' : `${itemCount} items`;
  const basket = checkedCount === itemCount ? 'all' : String(checkedCount);
  return `${items} · ${basket} in the basket`;
}

/**
 * Which list should move to today's date (R17, D-32): the current (newest) list, when its date is
 * before `today` and none of its items is checked. An empty list counts as not started. Returns
 * its id, or `undefined` when nothing should move (no lists, dated today or later, or started).
 */
export function listToMoveToToday(
  lists: readonly ShoppingList[],
  items: readonly Item[],
  today: string,
): string | undefined {
  const current = getCurrentListId(lists);
  if (current === undefined || current >= today) return undefined;
  const started = items.some((item) => item.listId === current && item.checked);
  return started ? undefined : current;
}

/**
 * The path to show after a list moved from `fromId` to `toId`: the list's page and its shopping
 * mode follow the list. Returns `undefined` for every other path, which stays as it is.
 */
export function pathAfterListMove(
  pathname: string,
  fromId: string,
  toId: string,
): string | undefined {
  if (pathname === `/lists/${fromId}`) return `/lists/${toId}`;
  if (pathname === `/lists/${fromId}/shop`) return `/lists/${toId}/shop`;
  return undefined;
}
