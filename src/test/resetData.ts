import { itemsCollection, listsCollection } from '../data/collections';

/**
 * Empties localStorage and the in-memory collections, and removes the applied theme, so each test
 * starts with no data.
 *
 * A write from the previous test may still be in flight (optimistic, not yet persisted), and the
 * collection keeps showing it until it settles. Waiting one macrotask lets it settle first.
 * `clearStorage()` then removes the collection's key and refreshes the live collection from storage.
 */
export async function resetData(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
  localStorage.clear();
  // The theme lives on <html> (src/data/theme.ts); start each test with no theme applied.
  delete document.documentElement.dataset.theme;
  document.documentElement.style.colorScheme = '';
  listsCollection.utils.clearStorage();
  itemsCollection.utils.clearStorage();
}
