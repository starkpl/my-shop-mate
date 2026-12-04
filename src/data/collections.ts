import { createCollection, localStorageCollectionOptions } from '@tanstack/react-db';
import type { Item, ShoppingList } from './types';

/*
 * The app's two TanStack DB collections, each persisted to its own localStorage key (D-08).
 * Collections are module-level singletons, like Angular root-provided services: every component
 * that queries them shares the same data, and a write in one place updates every live query.
 * Only code in src/data/ imports this file (and tests, to seed, reset and inspect data).
 */

export const listsCollection = createCollection(
  localStorageCollectionOptions<ShoppingList, string>({
    storageKey: 'msm:lists',
    getKey: (list) => list.id,
  }),
);

export const itemsCollection = createCollection(
  localStorageCollectionOptions<Item, string>({
    storageKey: 'msm:items',
    getKey: (item) => item.id,
  }),
);

export const SCHEMA_VERSION_KEY = 'msm:schemaVersion';
export const SCHEMA_VERSION = 1;

/** Records the storage format version once, so a later slice can migrate old data. */
export function ensureSchemaVersion(): void {
  if (localStorage.getItem(SCHEMA_VERSION_KEY) === null) {
    localStorage.setItem(SCHEMA_VERSION_KEY, String(SCHEMA_VERSION));
  }
}
