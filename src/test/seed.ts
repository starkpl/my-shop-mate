import { itemsCollection } from '../data/collections';
import { ensureList } from '../data/lists';

type SeedItem = string | { name: string; checked: boolean };

/**
 * Starts a test with existing data: creates each list and its items, given newest item first
 * (the order they're shown in). Waits until everything is saved.
 */
export async function seedLists(lists: Record<string, SeedItem[]>): Promise<void> {
  for (const [listId, items] of Object.entries(lists)) {
    await ensureList(listId);
    // Give each item a distinct `createdAt`, the first one the newest.
    const now = Date.now();
    const writes = items.map((item, index) =>
      itemsCollection.insert({
        id: crypto.randomUUID(),
        listId,
        name: typeof item === 'string' ? item : item.name,
        checked: typeof item === 'string' ? false : item.checked,
        createdAt: new Date(now - index * 1000).toISOString(),
      }),
    );
    await Promise.all(writes.map((write) => write.when('settled')));
  }
}
