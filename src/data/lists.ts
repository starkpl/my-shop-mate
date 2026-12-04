import { useLiveQuery } from '@tanstack/react-db';
import { todayListId } from '../lib/dates';
import { getCurrentListId, summarizeLists } from '../lib/lists';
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
  await listsCollection.insert({ id, createdAt: new Date().toISOString() }).when('settled');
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

/** Every list, newest first, with its item counts, for the history screen (R4). */
export function useListSummaries(): ListSummary[] {
  const { data: lists } = useLiveQuery({ query: (q) => q.from({ list: listsCollection }) });
  const { data: items } = useLiveQuery({ query: (q) => q.from({ item: itemsCollection }) });
  return summarizeLists(lists, items);
}
