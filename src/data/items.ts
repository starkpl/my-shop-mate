import { eq, useLiveQuery } from '@tanstack/react-db';
import { isAlreadyOnList } from '../lib/items';
import { itemsCollection } from './collections';
import type { Item } from './types';

/**
 * The items of one list, newest first (R6). Re-renders whenever those items change.
 * With no `listId` the query is switched off and the result is an empty array.
 */
export function useListItems(listId: string | undefined): Item[] {
  const { data } = useLiveQuery({
    // Returning `undefined` disables the query (hooks can't be called conditionally, so this is
    // how a live query is made optional).
    query: (q) =>
      listId === undefined
        ? undefined
        : q
            .from({ item: itemsCollection })
            .where(({ item }) => eq(item.listId, listId))
            .orderBy(({ item }) => item.createdAt, 'desc'),
  });
  return data ?? [];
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
  });
}

/** Flips an item between checked and unchecked (R7). */
export function toggleItem(id: string): void {
  itemsCollection.update(id, (draft) => {
    draft.checked = !draft.checked;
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
  const targetItems = itemsCollection.toArray.filter((other) => other.listId === targetListId);
  if (isAlreadyOnList(item.name, targetItems)) return false;
  addItem(targetListId, item.name);
  return true;
}
