import { ensureSchemaVersion, listsCollection } from './collections';

/**
 * Makes sure the list with this id (a local date) exists, creating it if needed.
 * Waits for the collection to load from storage first, so an existing list is never overwritten.
 */
export async function ensureList(id: string): Promise<void> {
  ensureSchemaVersion();
  await listsCollection.preload();
  if (listsCollection.has(id)) return;
  await listsCollection.insert({ id, createdAt: new Date().toISOString() }).when('settled');
}
