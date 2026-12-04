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

/**
 * The name to save after editing an item (R15, D-27), or `undefined` when nothing should be written:
 * the input is trimmed (R6), an empty one keeps the old name (deleting is R8's job), and an unchanged
 * one writes nothing. The check is case-sensitive, so changing only the casing is a real edit.
 * Duplicates are allowed: R10 is only about copying.
 */
export function editedName(oldName: string, input: string): string | undefined {
  const trimmed = input.trim();
  if (trimmed === '' || trimmed === oldName) return undefined;
  return trimmed;
}

/** Items whose move between the shopping-mode groups hasn't happened yet (R11, D-24). */
export type HeldItems = {
  /** Just ticked: still shown in the top group, in place, until the delay ends. */
  top?: ReadonlySet<string>;
  /** Just unticked from the bottom group: still shown there until the animated move back. */
  bottom?: ReadonlySet<string>;
};

/**
 * Shopping mode's order (R11, D-24): items still to get first, then the ones in the basket. A
 * stable partition, not a new sort: each group keeps the order of `items`. `held` overrides an
 * item's group while its move is pending.
 */
export function orderForShopping<T extends Pick<Item, 'id' | 'checked'>>(
  items: readonly T[],
  held: HeldItems = {},
): { toGet: T[]; inBasket: T[] } {
  const toGet: T[] = [];
  const inBasket: T[] = [];
  for (const item of items) {
    const inTop = held.top?.has(item.id) || (!item.checked && !held.bottom?.has(item.id));
    (inTop ? toGet : inBasket).push(item);
  }
  return { toGet, inBasket };
}

/** The fields that decide an item's position in its list (R14, D-25). */
type Sortable = Pick<Item, 'id' | 'createdAt' | 'sortKey'>;

/**
 * An item's position key, lower first (R14, D-25). Items saved before slice 11 have no `sortKey`;
 * for them the newer item gets the lower key, which is exactly the old "newest first" order, so no
 * migration is needed.
 */
export function itemSortKey(item: Sortable): number {
  return item.sortKey ?? -Date.parse(item.createdAt);
}

/** A sorted copy of `items` in list order (R14): by `itemSortKey`, then by `id`, so it's always defined. */
export function sortItems<T extends Sortable>(items: readonly T[]): T[] {
  return [...items].sort(
    (a, b) => itemSortKey(a) - itemSortKey(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}

/**
 * The key for a new item, so it goes to the top (R6, R9): below every key in the list, even above
 * an item that was dragged to the top. `now` is only used for an empty list.
 */
export function sortKeyForTop(items: readonly Sortable[], now: number = Date.now()): number {
  if (items.length === 0) return -now;
  return Math.min(...items.map(itemSortKey)) - 1;
}

/**
 * The new key for the item at `fromIndex` of `orderedItems` (already in list order), so it lands at
 * `toIndex` (R14, D-25): the midpoint between its new neighbours, first key − 1 at the top, last
 * key + 1 at the bottom. Returns `'renumber'` when the midpoint can't be told apart from a
 * neighbour (floating-point precision ran out); the caller then rewrites every key in the list.
 */
export function sortKeyForMove(
  orderedItems: readonly Sortable[],
  fromIndex: number,
  toIndex: number,
): number | 'renumber' {
  const moved = orderedItems[fromIndex];
  if (moved === undefined) throw new RangeError(`No item at index ${fromIndex}`);
  if (fromIndex === toIndex) return itemSortKey(moved);

  // The neighbours in the new order: the list without the moved item, split at `toIndex`.
  const others = orderedItems.filter((_, index) => index !== fromIndex);
  const before = others[toIndex - 1];
  const after = others[toIndex];

  if (before === undefined)
    return after === undefined ? itemSortKey(moved) : itemSortKey(after) - 1;
  if (after === undefined) return itemSortKey(before) + 1;

  const low = itemSortKey(before);
  const high = itemSortKey(after);
  const middle = (low + high) / 2;
  return middle > low && middle < high ? middle : 'renumber';
}
