import { eq, useLiveQuery } from '@tanstack/react-db';
import { itemsCollection } from './collections';
import type { Item } from './types';

/** The items of one list, newest first (R6). Re-renders whenever those items change. */
export function useListItems(listId: string): Item[] {
  const { data } = useLiveQuery({
    query: (q) =>
      q
        .from({ item: itemsCollection })
        .where(({ item }) => eq(item.listId, listId))
        .orderBy(({ item }) => item.createdAt, 'desc'),
  });
  return data;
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
