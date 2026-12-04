import { createTransaction } from '@tanstack/react-db';
import { exportFileName, serializeBackup, type Backup } from '../lib/backup';
import { sortItems } from '../lib/items';
import { ensureSchemaVersion, itemsCollection, listsCollection } from './collections';

/** An export ready to download: its file name and text, and how much it holds. */
export type ExportFile = { fileName: string; text: string; listCount: number; itemCount: number };

/** Every list and item, as an export file (R16). Waits for both collections to load first. */
export async function createExportFile(now: Date = new Date()): Promise<ExportFile> {
  await Promise.all([listsCollection.preload(), itemsCollection.preload()]);
  // Lists newest first, and each list's items together in list order (R14), so the file reads
  // like the app. Each item keeps its own `sortKey`, which is what import uses.
  const lists = [...listsCollection.toArray].sort((a, b) => b.id.localeCompare(a.id));
  const items = lists.flatMap((list) =>
    sortItems(itemsCollection.toArray.filter((item) => item.listId === list.id)),
  );
  return {
    fileName: exportFileName(now),
    text: serializeBackup(lists, items, now),
    listCount: lists.length,
    itemCount: items.length,
  };
}

/**
 * Import (R16, D-30): replaces every list and item on this device with the file's. Not a merge:
 * anything not in the file is deleted. `backup` must come from `parseBackup`, which checked it.
 *
 * One transaction covers both collections, so live queries never show a half-imported state (old
 * items under new lists). Each collection writes its whole localStorage key at once, items first:
 * the bigger write is the one most likely to fail (storage full), and then nothing has changed.
 */
export async function replaceAllData(backup: Pick<Backup, 'lists' | 'items'>): Promise<void> {
  ensureSchemaVersion();
  await Promise.all([listsCollection.preload(), itemsCollection.preload()]);

  const transaction = createTransaction({
    mutationFn: async ({ transaction }) => {
      await itemsCollection.utils.acceptMutations(transaction);
      await listsCollection.utils.acceptMutations(transaction);
    },
  });
  transaction.mutate(() => {
    // Delete everything, then insert the file's rows. TanStack DB merges a delete and an insert of
    // the same key (a list date that's on the device and in the file) into one update.
    const itemIds = itemsCollection.toArray.map((item) => item.id);
    const listIds = listsCollection.toArray.map((list) => list.id);
    if (itemIds.length > 0) itemsCollection.delete(itemIds);
    if (listIds.length > 0) listsCollection.delete(listIds);
    if (backup.lists.length > 0) listsCollection.insert(backup.lists);
    if (backup.items.length > 0) itemsCollection.insert(backup.items);
  });
  await transaction.when('settled');
}
