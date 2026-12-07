import { describe, expect, it } from 'vitest';
import type { Item, ShoppingList } from '../data/types';
import {
  exportFileName,
  formatBackupCounts,
  isListId,
  parseBackup,
  serializeBackup,
} from './backup';
import { sortItems } from './items';

const lists: ShoppingList[] = [
  { id: '2026-11-28', uid: 'uid-2026-11-28', createdAt: '2026-11-28T08:00:00.000Z' },
  { id: '2026-12-04', uid: 'uid-2026-12-04', createdAt: '2026-12-04T08:00:00.000Z' },
];

const items: Item[] = [
  {
    id: 'a',
    listId: '2026-12-04',
    name: 'Mleko',
    checked: false,
    createdAt: '2026-12-04T09:00:00.000Z',
    sortKey: 2.5,
  },
  {
    id: 'b',
    listId: '2026-12-04',
    name: 'Żółty ser',
    checked: true,
    createdAt: '2026-12-04T09:01:00.000Z',
    sortKey: -3,
  },
  // Saved before slice 11: no sortKey.
  {
    id: 'c',
    listId: '2026-11-28',
    name: 'Bread',
    checked: true,
    createdAt: '2026-11-28T09:00:00Z',
  },
];

const now = new Date(2026, 11, 5, 18, 30);

/** A valid file's object, for tests that break one field. */
const validFile = () => JSON.parse(serializeBackup(lists, items, now));

/** The error message for a file built from `file`. */
const errorFor = (file: unknown) => {
  const result = parseBackup(JSON.stringify(file));
  return result.ok ? undefined : result.error;
};

describe('exportFileName', () => {
  it('uses the local date', () => {
    expect(exportFileName(new Date(2026, 0, 3, 0, 15))).toBe('myshopmate-2026-01-03.json');
  });
});

describe('serializeBackup', () => {
  it('writes the header, every list newest first and every item as stored', () => {
    const file = validFile();

    expect(file).toEqual({
      app: 'myshopmate',
      schemaVersion: 1,
      exportedAt: now.toISOString(),
      lists: [lists[1], lists[0]],
      items,
    });
  });

  it('writes only the stored fields of each row', () => {
    const rows = {
      lists: lists.map((list) => ({ ...list, $key: list.id, $origin: 'local' })),
      items: items.map((item) => ({ ...item, $key: item.id, $hasPendingWrites: false })),
    };
    const file = JSON.parse(serializeBackup(rows.lists, rows.items, now));

    expect(file.lists).toEqual([lists[1], lists[0]]);
    expect(file.items).toEqual(items);
  });

  it("writes each list's uid (D-33)", () => {
    expect(validFile().lists.map((list: { uid: string }) => list.uid)).toEqual([
      'uid-2026-12-04',
      'uid-2026-11-28',
    ]);
  });

  it('keeps a missing sortKey missing', () => {
    expect(validFile().items[2]).not.toHaveProperty('sortKey');
  });
});

describe('parseBackup', () => {
  it('reads back what serializeBackup wrote, with the same lists, items and order', () => {
    const result = parseBackup(serializeBackup(lists, items, now));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.backup.exportedAt).toBe(now.toISOString());
    expect(result.backup.lists).toEqual([lists[1], lists[0]]);
    expect(result.backup.items).toEqual(items);
    // A custom order (R14) survives the round trip.
    expect(sortItems(result.backup.items).map((item) => item.name)).toEqual(
      sortItems(items).map((item) => item.name),
    );
  });

  it('accepts a file with no lists', () => {
    const result = parseBackup(serializeBackup([], [], now));
    expect(result).toEqual({
      ok: true,
      backup: expect.objectContaining({ lists: [], items: [] }),
    });
  });

  it("keeps each list's uid (D-33)", () => {
    const result = parseBackup(JSON.stringify(validFile()));
    expect(result.ok && result.backup.lists.map((list) => list.uid)).toEqual([
      'uid-2026-12-04',
      'uid-2026-11-28',
    ]);
  });

  it('gives a list without a uid a new one, so files from before slice 13 import', () => {
    const file = validFile();
    delete file.lists[0].uid;
    delete file.lists[1].uid;

    const result = parseBackup(JSON.stringify(file));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const [first, second] = result.backup.lists;
    expect(first).toEqual({ ...lists[1], uid: expect.any(String) });
    expect(first?.uid).not.toBe('');
    expect(second?.uid).not.toBe(first?.uid);
  });

  it('drops unknown fields and trims names', () => {
    const file = validFile();
    file.extra = true;
    file.lists[0].color = 'red';
    file.items[0].name = '  Mleko ';
    file.items[0].note = 'x';

    const result = parseBackup(JSON.stringify(file));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.backup).not.toHaveProperty('extra');
    expect(result.backup.lists[0]).toEqual(lists[1]);
    expect(result.backup.items[0]).toEqual(items[0]);
  });

  it('ignores a "__proto__" key in the file', () => {
    const text = serializeBackup(lists, items, now).replace(
      '"name": "Mleko"',
      '"name": "Mleko", "__proto__": { "polluted": true }',
    );
    const result = parseBackup(text);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.backup.items[0]).toEqual(items[0]);
    expect(Object.getPrototypeOf(result.backup.items[0])).toBe(Object.prototype);
  });

  it('rejects text that is not JSON', () => {
    expect(parseBackup('{ not json')).toEqual({ ok: false, error: "This file isn't valid JSON." });
  });

  it.each([
    ['an array', []],
    ['a number', 3],
    ['null', null],
    ['another app', { ...validFile(), app: 'other' }],
    ['no app', { ...validFile(), app: undefined }],
  ])('rejects %s', (_, file) => {
    expect(errorFor(file)).toBe("This isn't a MyShopMate export file.");
  });

  it.each([2, 0, '1', undefined])('rejects schemaVersion %j', (schemaVersion) => {
    expect(errorFor({ ...validFile(), schemaVersion })).toMatch(/different version/);
  });

  it('rejects a missing export time', () => {
    expect(errorFor({ ...validFile(), exportedAt: 'yesterday' })).toMatch(/export time/);
  });

  it('rejects missing lists or items', () => {
    expect(errorFor({ ...validFile(), lists: undefined })).toMatch(/no lists or items/);
    expect(errorFor({ ...validFile(), items: {} })).toMatch(/no lists or items/);
  });

  it.each(['2026-12-4', '2026-02-30', '2026-13-01', '26-12-04', 'today', 20261204])(
    'rejects the list id %j',
    (id) => {
      const file = validFile();
      file.lists[1].id = id;
      expect(errorFor(file)).toBe("List 2 doesn't have a date as its id (YYYY-MM-DD).");
    },
  );

  it('rejects a list that is not an object or has no creation time', () => {
    expect(errorFor({ ...validFile(), lists: ['2026-12-04'] })).toBe("List 1 isn't a list.");
    const file = validFile();
    file.lists[0].createdAt = 'soon';
    expect(errorFor(file)).toBe('List 1 has no valid creation time.');
  });

  it('rejects the same list twice', () => {
    const file = validFile();
    file.lists.push({ ...file.lists[0] });
    expect(errorFor(file)).toBe('The list for 2026-12-04 is in the file twice.');
  });

  it('rejects a uid that is not a non-empty string', () => {
    const file = validFile();
    file.lists[1].uid = 42;
    expect(errorFor(file)).toBe('List 2 has an invalid uid.');
    file.lists[1].uid = '';
    expect(errorFor(file)).toBe('List 2 has an invalid uid.');
  });

  it('rejects two lists with the same uid', () => {
    const file = validFile();
    file.lists[1].uid = file.lists[0].uid;
    expect(errorFor(file)).toBe('The list for 2026-11-28 has the same uid as another list.');
  });

  it('rejects an item whose list is not in the file', () => {
    const file = validFile();
    file.items[1].listId = '2026-12-01';
    expect(errorFor(file)).toBe("Item 2 belongs to a list that isn't in the file.");
  });

  it.each([
    ['id', '', 'Item 1 has no id.'],
    ['id', 7, 'Item 1 has no id.'],
    ['name', '   ', 'Item 1 has no name.'],
    ['name', undefined, 'Item 1 has no name.'],
    ['checked', 'yes', 'Item 1 has no valid checked state.'],
    ['createdAt', 'not a date', 'Item 1 has no valid creation time.'],
    ['createdAt', undefined, 'Item 1 has no valid creation time.'],
    ['sortKey', '3', 'Item 1 has an invalid position.'],
    ['sortKey', null, 'Item 1 has an invalid position.'],
  ])('rejects an item with %s %j', (field, value, error) => {
    const file = validFile();
    file.items[0][field] = value;
    expect(errorFor(file)).toBe(error);
  });

  it('rejects a non-finite sortKey', () => {
    // JSON has no Infinity or NaN, but a huge number parses as Infinity.
    const text = serializeBackup(lists, items, now).replace('"sortKey": 2.5', '"sortKey": 1e400');
    expect(parseBackup(text)).toEqual({ ok: false, error: 'Item 1 has an invalid position.' });
  });

  it('rejects two items with the same id', () => {
    const file = validFile();
    file.items[2].id = 'a';
    expect(errorFor(file)).toBe('Item 3 has the same id as another item.');
  });
});

describe('isListId', () => {
  it('accepts real dates, including 29 Feb in a leap year', () => {
    expect(isListId('2026-12-04')).toBe(true);
    expect(isListId('2028-02-29')).toBe(true);
  });

  it('rejects impossible dates', () => {
    expect(isListId('2026-02-29')).toBe(false);
    expect(isListId('2026-00-10')).toBe(false);
  });
});

describe('formatBackupCounts', () => {
  it('counts lists and items, singular for one', () => {
    expect(formatBackupCounts(3, 24)).toBe('3 lists and 24 items');
    expect(formatBackupCounts(1, 1)).toBe('1 list and 1 item');
    expect(formatBackupCounts(0, 0)).toBe('0 lists and 0 items');
  });
});
