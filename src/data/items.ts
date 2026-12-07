import { eq, useLiveQuery } from '@tanstack/react-db';
import { isAlreadyOnList, sortItems, sortKeyForMove, sortKeyForTop } from '../lib/items';
import { itemsCollection } from './collections';
import type { Item } from './types';

/**
 * The items of one list, in list order (R14): the order set by dragging, new items on top (R6).
 * Re-renders whenever those items change. With no `listId` the query is switched off and the
 * result is an empty array.
 */
export function useListItems(listId: string | undefined): Item[] {
  const { data } = useLiveQuery({
    // Returning `undefined` disables the query (hooks can't be called conditionally, so this is
    // how a live query is made optional).
    query: (q) =>
      listId === undefined
        ? undefined
        : q.from({ item: itemsCollection }).where(({ item }) => eq(item.listId, listId)),
  });
  // Sorted in JS rather than with the query's `orderBy`: the order key has a fallback for items
  // saved before slice 11 (`itemSortKey`), and a list holds only a few dozen items.
  return sortItems(data ?? []);
}

/**
 * Every item on every list, in no particular order: the history the add input suggests names from
 * (R18). Re-renders whenever any item changes.
 */
export function useAllItems(): Item[] {
  const { data } = useLiveQuery({ query: (q) => q.from({ item: itemsCollection }) });
  return data ?? [];
}

/** The items of one list as they are in the collection right now, outside React. */
function itemsOfList(listId: string): Item[] {
  return itemsCollection.toArray.filter((item) => item.listId === listId);
}

/** Adds an unchecked item to the top of a list. Ignores empty or whitespace-only names (R6). */
export function addItem(listId: string, name: string): void {
  const trimmed = name.trim();
  if (!trimmed) return;
  itemsCollection.insert({
    id: crypto.randomUUID(),
    listId,
    name: trimmed,
    checked: false,
    createdAt: new Date().toISOString(),
    // Above every other item, even one that was dragged to the top (R6, R14).
    sortKey: sortKeyForTop(itemsOfList(listId)),
  });
}

/**
 * Moves an item to position `toIndex` (0 = top) of its list, as shown by `useListItems` (R14).
 * Writes only the moved item's `sortKey`, or nothing if it's already there or `toIndex` is out of
 * range. In the rare case that the keys around the new position are too close together (D-25), it
 * renumbers the whole list.
 */
export function moveItem(listId: string, itemId: string, toIndex: number): void {
  const ordered = sortItems(itemsOfList(listId));
  const moved = ordered.find((item) => item.id === itemId);
  if (moved === undefined || toIndex < 0 || toIndex >= ordered.length) return;
  const fromIndex = ordered.indexOf(moved);
  if (fromIndex === toIndex) return;

  const sortKey = sortKeyForMove(ordered, fromIndex, toIndex);
  if (sortKey !== 'renumber') {
    itemsCollection.update(itemId, (draft) => {
      draft.sortKey = sortKey;
    });
    return;
  }

  // Renumber: the new order, with integer keys 0, 1, 2…, written in one transaction.
  const reordered = ordered.filter((item) => item.id !== itemId);
  reordered.splice(toIndex, 0, moved);
  itemsCollection.update(
    reordered.map((item) => item.id),
    (drafts) => {
      drafts.forEach((draft, index) => {
        draft.sortKey = index;
      });
    },
  );
}

/** Flips an item between checked and unchecked (R7). */
export function toggleItem(id: string): void {
  itemsCollection.update(id, (draft) => {
    draft.checked = !draft.checked;
  });
}

/**
 * Renames an item (R15). Writes only `name`, trimmed (R6), so the item keeps its id, checked state
 * and position. Ignores an empty or whitespace-only name. Callers decide with `editedName` whether
 * there's anything to write.
 */
export function renameItem(id: string, name: string): void {
  const trimmed = name.trim();
  if (!trimmed) return;
  itemsCollection.update(id, (draft) => {
    draft.name = trimmed;
  });
}

/** Removes an item (R8). */
export function deleteItem(id: string): void {
  itemsCollection.delete(id);
}

/**
 * Copies an item to another list (R9): a new, unchecked item with the same (trimmed) name, at the
 * top. Does nothing if that list already has an item with the same name (R10).
 * Waits for the items to load from storage first, so the duplicate check never runs on an empty,
 * not-yet-synced collection. Resolves to whether it added the item.
 */
export async function copyItemToList(
  item: Pick<Item, 'name'>,
  targetListId: string,
): Promise<boolean> {
  await itemsCollection.preload();
  if (isAlreadyOnList(item.name, itemsOfList(targetListId))) return false;
  addItem(targetListId, item.name);
  return true;
}
