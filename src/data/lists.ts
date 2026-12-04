import { getCurrentListId } from '../lib/lists';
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

/**
 * The id of the list the app opens on: the current (newest) list (R3, D-05). Creates the list for
 * `todayId` only when there are no lists at all, so a list started days ago stays current.
 */
export async function openCurrentList(todayId: string): Promise<string> {
  ensureSchemaVersion();
  await listsCollection.preload();
  const currentId = getCurrentListId(listsCollection.toArray);
  if (currentId !== undefined) return currentId;
  await ensureList(todayId);
  return todayId;
}
