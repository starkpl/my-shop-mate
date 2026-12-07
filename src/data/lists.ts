import { createTransaction, useLiveQuery } from '@tanstack/react-db';
import { todayListId } from '../lib/dates';
import {
  getCurrentListId,
  listToMoveToToday,
  pathAfterListMove,
  summarizeLists,
} from '../lib/lists';
import { ensureSchemaVersion, itemsCollection, listsCollection } from './collections';
import type { ListSummary } from './types';

/**
 * Makes sure the list with this id (a local date) exists, creating it if needed.
 * Waits for the collection to load from storage first, so an existing list is never overwritten.
 */
export async function ensureList(id: string): Promise<void> {
  ensureSchemaVersion();
  await listsCollection.preload();
  if (listsCollection.has(id)) return;
  await listsCollection
    .insert({ id, uid: crypto.randomUUID(), createdAt: new Date().toISOString() })
    .when('settled');
}

/**
 * Gives every list saved before slice 13 a `uid` (D-33), in one write, and leaves lists that have
 * one as they are. Writes nothing when every list has one. The field is additive, so the schema
 * version stays 1.
 */
export async function ensureListUids(): Promise<void> {
  await listsCollection.preload();
  // Stored data can predate the field, whatever the type says.
  const missing = listsCollection.toArray.filter((list) => !list.uid);
  if (missing.length === 0) return;
  await listsCollection
    .update(
      missing.map((list) => list.id),
      (drafts) => {
        for (const draft of drafts) draft.uid = crypto.randomUUID();
      },
    )
    .when('settled');
}

/**
 * Moves the current list to today's date when it hasn't been started (R17, D-32): its date is
 * before today and none of its items is checked. The date is the list's id (D-06), so this inserts
 * today's list (keeping `uid` and `createdAt`), points every item at it (ids, checked state and
 * order unchanged) and deletes the old list.
 *
 * One transaction covers both collections, as in `replaceAllData`, so live queries never show a
 * half-moved list. Items are written first: the bigger write is the likelier to fail (storage
 * full), and then nothing has changed. The decision and the optimistic write happen with no
 * `await` in between, so a second call made while the first is still saving finds nothing to do.
 *
 * Returns the old and new ids, or `undefined` when nothing moved.
 */
export async function moveCurrentListToToday(): Promise<{ from: string; to: string } | undefined> {
  await Promise.all([listsCollection.preload(), itemsCollection.preload()]);
  const today = todayListId();
  const from = listToMoveToToday(listsCollection.toArray, itemsCollection.toArray, today);
  const old = from === undefined ? undefined : listsCollection.get(from);
  // Today's list can't exist (it would be the current list), but never overwrite one.
  if (from === undefined || old === undefined || listsCollection.has(today)) return undefined;

  ensureSchemaVersion();
  const itemIds = itemsCollection.toArray
    .filter((item) => item.listId === from)
    .map((item) => item.id);
  const transaction = createTransaction({
    mutationFn: async ({ transaction }) => {
      await itemsCollection.utils.acceptMutations(transaction);
      await listsCollection.utils.acceptMutations(transaction);
    },
  });
  transaction.mutate(() => {
    // Only the stored fields: rows read from a collection also carry virtual ones (`$key`…).
    listsCollection.insert({ id: today, uid: old.uid, createdAt: old.createdAt });
    if (itemIds.length > 0) {
      itemsCollection.update(itemIds, (drafts) => {
        for (const draft of drafts) draft.listId = today;
      });
    }
    listsCollection.delete(from);
  });
  await transaction.when('settled');
  return { from, to: today };
}

/**
 * The start-up data work, run before the router is created (R17, D-32, D-33): gives old lists a
 * `uid`, then moves an unstarted current list to today. `path` is the path the app is opening; if
 * it pointed at the moved list (its page or shopping mode), returns the path to open instead.
 *
 * Never throws: if storage fails, the error is logged, the data stays as it is and the app starts
 * anyway.
 */
export async function prepareListsForStart(path: string): Promise<string | undefined> {
  try {
    await ensureListUids();
    const moved = await moveCurrentListToToday();
    return moved && pathAfterListMove(path, moved.from, moved.to);
  } catch (error) {
    console.error('Could not prepare the lists on start', error);
    return undefined;
  }
}

/**
 * "New list" (R1, R2): creates today's list unless it already exists, and returns its id so the
 * caller can navigate to it. Never creates a second list for the same date.
 */
export async function startTodayList(): Promise<string> {
  const id = todayListId();
  await ensureList(id);
  return id;
}

/** The current (newest) list's id once the lists have loaded, or `undefined` if there are none (R3). */
export async function loadCurrentListId(): Promise<string | undefined> {
  await listsCollection.preload();
  return getCurrentListId(listsCollection.toArray);
}

/** Whether a list with this id exists, once the lists have loaded. */
export async function listExists(id: string): Promise<boolean> {
  await listsCollection.preload();
  return listsCollection.has(id);
}

/** The current (newest) list's id, kept up to date as lists are added (D-05). */
export function useCurrentListId(): string | undefined {
  const { data } = useLiveQuery({ query: (q) => q.from({ list: listsCollection }) });
  return getCurrentListId(data);
}

/**
 * Whether the list with this id exists, kept up to date: it turns false when the list moves to
 * today (R17), possibly from another tab.
 */
export function useListExists(id: string): boolean {
  const { data } = useLiveQuery({ query: (q) => q.from({ list: listsCollection }) });
  return data.some((list) => list.id === id);
}

/** Every list, newest first, with its item counts, for the history screen (R4). */
export function useListSummaries(): ListSummary[] {
  const { data: lists } = useLiveQuery({ query: (q) => q.from({ list: listsCollection }) });
  const { data: items } = useLiveQuery({ query: (q) => q.from({ item: itemsCollection }) });
  return summarizeLists(lists, items);
}
