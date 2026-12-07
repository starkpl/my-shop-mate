import type { Item, ShoppingList } from '../data/types';
import { todayListId } from './dates';

/*
 * The export file (R16, D-30): every list and item as JSON, to move the data to another browser.
 * Pure functions only: reading and writing the collections is src/data/backup.ts's job.
 */

/** The file format's version. It follows the storage format (`msm:schemaVersion`, currently 1). */
export const BACKUP_SCHEMA_VERSION = 1;

/** Files larger than this are refused before reading: localStorage holds about 5 MB in all. */
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

/** The contents of an export file. */
export type Backup = {
  app: 'myshopmate';
  schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  exportedAt: string; // ISO timestamp
  lists: ShoppingList[];
  items: Item[];
};

/** The result of reading an import file: the data, or a message to show the user. */
export type ParseBackupResult = { ok: true; backup: Backup } | { ok: false; error: string };

/** The export's file name, with the local date: `myshopmate-2026-12-05.json`. */
export function exportFileName(now: Date = new Date()): string {
  return `myshopmate-${todayListId(now)}.json`;
}

/** The export file's text: every list and item as stored, indented so it stays readable. */
export function serializeBackup(
  lists: readonly ShoppingList[],
  items: readonly Item[],
  now: Date = new Date(),
): string {
  const backup: Backup = {
    app: 'myshopmate',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    // Lists newest first, like the app shows them; items in the order given.
    lists: [...lists].sort((a, b) => b.id.localeCompare(a.id)).map(listFields),
    items: items.map(itemFields),
  };
  return JSON.stringify(backup, null, 2);
}

/**
 * A list with only its stored fields. Rows read from a collection also carry TanStack DB's virtual
 * fields (`$key`, `$origin`…), which don't belong in the file.
 */
function listFields(list: ShoppingList): ShoppingList {
  return { id: list.id, uid: list.uid, createdAt: list.createdAt };
}

/** An item with only its stored fields; `sortKey` only when it has one (D-25). */
function itemFields(item: Item): Item {
  const { id, listId, name, checked, createdAt, sortKey } = item;
  return sortKey === undefined
    ? { id, listId, name, checked, createdAt }
    : { id, listId, name, checked, createdAt, sortKey };
}

/** Thrown while checking a file; its message is shown to the user. */
class InvalidBackupError extends Error {}

function fail(message: string): never {
  throw new InvalidBackupError(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

/** Whether `value` is a list id: a real calendar date written as `YYYY-MM-DD` (D-06). */
export function isListId(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const date = new Date(year, month - 1, day);
  // `new Date` rolls an impossible date over (31 Feb → 3 Mar), so compare the parts.
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/** A list as read from the file: `uid` is optional there (D-33), filled in once all are read. */
type ParsedList = Omit<ShoppingList, 'uid'> & { uid: string | undefined };

function parseList(value: unknown, index: number): ParsedList {
  const where = `List ${index + 1}`;
  if (!isRecord(value)) fail(`${where} isn't a list.`);
  if (!isListId(value.id)) fail(`${where} doesn't have a date as its id (YYYY-MM-DD).`);
  if (!isTimestamp(value.createdAt)) fail(`${where} has no valid creation time.`);
  const { uid } = value;
  // Files exported before slice 13 have no `uid`; one that is there must be a non-empty string.
  if (uid !== undefined && (typeof uid !== 'string' || uid === '')) {
    fail(`${where} has an invalid uid.`);
  }
  // A new object with only the known fields: anything else in the file is dropped.
  return { id: value.id, uid, createdAt: value.createdAt };
}

function parseItem(value: unknown, index: number, listIds: ReadonlySet<string>): Item {
  const where = `Item ${index + 1}`;
  if (!isRecord(value)) fail(`${where} isn't an item.`);
  if (typeof value.id !== 'string' || value.id === '') fail(`${where} has no id.`);
  if (typeof value.listId !== 'string' || !listIds.has(value.listId)) {
    fail(`${where} belongs to a list that isn't in the file.`);
  }
  if (typeof value.name !== 'string' || value.name.trim() === '') fail(`${where} has no name.`);
  if (typeof value.checked !== 'boolean') fail(`${where} has no valid checked state.`);
  if (!isTimestamp(value.createdAt)) fail(`${where} has no valid creation time.`);
  const { sortKey } = value;
  if (sortKey !== undefined && (typeof sortKey !== 'number' || !Number.isFinite(sortKey))) {
    fail(`${where} has an invalid position.`);
  }

  // A new object with only the known fields. `sortKey` is optional (D-25): items saved before
  // slice 11 have none, and stay without one.
  return itemFields({
    id: value.id,
    listId: value.listId,
    name: value.name.trim(), // R6: names are stored trimmed
    checked: value.checked,
    createdAt: value.createdAt,
    sortKey,
  });
}

function parseBackupValue(value: unknown): Backup {
  if (!isRecord(value) || value.app !== 'myshopmate') fail("This isn't a MyShopMate export file.");
  if (value.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    fail('This file comes from a different version of MyShopMate and can’t be imported.');
  }
  if (!isTimestamp(value.exportedAt)) fail('The file has no valid export time.');
  if (!Array.isArray(value.lists) || !Array.isArray(value.items)) {
    fail('The file has no lists or items.');
  }

  const parsedLists = value.lists.map(parseList);
  const listIds = new Set<string>();
  const listUids = new Set<string>();
  for (const list of parsedLists) {
    if (listIds.has(list.id)) fail(`The list for ${list.id} is in the file twice.`);
    listIds.add(list.id);
    if (list.uid !== undefined) {
      if (listUids.has(list.uid)) fail(`The list for ${list.id} has the same uid as another list.`);
      listUids.add(list.uid);
    }
  }
  // A list without a `uid` gets a new one (D-33), so older files still import.
  const lists = parsedLists.map((list) =>
    listFields({ ...list, uid: list.uid ?? crypto.randomUUID() }),
  );

  const items = value.items.map((item, index) => parseItem(item, index, listIds));
  const itemIds = new Set<string>();
  items.forEach((item, index) => {
    if (itemIds.has(item.id)) fail(`Item ${index + 1} has the same id as another item.`);
    itemIds.add(item.id);
  });

  return {
    app: 'myshopmate',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: value.exportedAt,
    lists,
    items,
  };
}

/**
 * Reads an import file's text (R16). The file is untrusted, so everything is checked: the app name,
 * `schemaVersion` 1, every list id a real `YYYY-MM-DD` date with no repeats, an optional `uid` per
 * list (a non-empty string, unique in the file; generated when missing), every item complete
 * (non-empty name, boolean `checked`, parseable `createdAt`, optional finite `sortKey`) with a
 * unique id and a `listId` that's in the file. Unknown fields are dropped and names are trimmed.
 * Returns the data, or the first problem as a message for the user.
 */
export function parseBackup(text: string): ParseBackupResult {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, error: "This file isn't valid JSON." };
  }
  try {
    return { ok: true, backup: parseBackupValue(value) };
  } catch (error) {
    if (error instanceof InvalidBackupError) return { ok: false, error: error.message };
    throw error;
  }
}

/** How much a file holds, for messages: "3 lists and 24 items", "1 list and 1 item". */
export function formatBackupCounts(listCount: number, itemCount: number): string {
  const lists = listCount === 1 ? '1 list' : `${listCount} lists`;
  const items = itemCount === 1 ? '1 item' : `${itemCount} items`;
  return `${lists} and ${items}`;
}
