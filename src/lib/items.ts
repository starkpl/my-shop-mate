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
