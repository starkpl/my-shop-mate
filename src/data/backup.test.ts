import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseBackup } from '../lib/backup';
import { sortItems } from '../lib/items';
import { resetData } from '../test/resetData';
import { seedLists } from '../test/seed';
import { createExportFile, replaceAllData } from './backup';
import { itemsCollection, listsCollection } from './collections';
import { moveItem } from './items';

const namesInOrder = (listId: string) =>
  sortItems(itemsCollection.toArray.filter((item) => item.listId === listId)).map(
    (item) => item.name,
  );
/** A row without TanStack DB's virtual fields (`$key`, `$origin`…): what the file holds. */
const stripVirtual = <T extends object>(row: T) =>
  Object.fromEntries(Object.entries(row).filter(([key]) => !key.startsWith('$')));
const storedLists = () => listsCollection.toArray.map(stripVirtual);
const storedItems = () => itemsCollection.toArray.map(stripVirtual);
const listIds = () => listsCollection.toArray.map((list) => list.id).sort();
/** The keys of a collection's localStorage object, without TanStack DB's type prefix (`s:`). */
const storedKeys = (key: string) =>
  Object.keys(JSON.parse(localStorage.getItem(key) ?? '{}'))
    .map((k) => k.replace(/^s:/, ''))
    .sort();

/** Exports, checks the file parses, and returns its data. */
async function exportAndParse() {
  const file = await createExportFile(new Date(2026, 11, 5, 10, 0));
  const result = parseBackup(file.text);
  if (!result.ok) throw new Error(result.error);
  return { file, backup: result.backup };
}

describe('export and import (R16)', () => {
  afterEach(() => vi.useRealTimers());

  it('exports every list and item, named with the local date', async () => {
    await seedLists({
      '2026-12-04': ['Milk', { name: 'Tea', checked: true }],
      '2026-11-28': [],
    });

    const { file, backup } = await exportAndParse();

    expect(file.fileName).toBe('myshopmate-2026-12-05.json');
    expect(backup.lists.map((list) => list.id)).toEqual(['2026-12-04', '2026-11-28']);
    expect(backup.items).toHaveLength(2);
    expect(backup.items).toEqual(expect.arrayContaining(storedItems()));
  });

  it("writes each list's items together, in list order, lists newest first", async () => {
    // Seeded one list after the other, so the older list's items are the newer ones by createdAt.
    await seedLists({ '2026-12-04': ['Milk', 'Eggs'] });
    await seedLists({ '2026-11-28': ['Tea', 'Bread'] });

    const { backup } = await exportAndParse();

    expect(backup.items.map((item) => `${item.listId} ${item.name}`)).toEqual([
      '2026-12-04 Milk',
      '2026-12-04 Eggs',
      '2026-11-28 Tea',
      '2026-11-28 Bread',
    ]);
  });

  it('importing an export on an empty device recreates the same lists, items and order', async () => {
    await seedLists({ '2026-12-04': ['Milk', 'Eggs', 'Bread'], '2026-11-28': ['Tea'] });
    moveItem('2026-12-04', itemsCollection.toArray.find((i) => i.name === 'Bread')?.id ?? '', 0);
    const lists = storedLists();
    const items = storedItems();
    const { backup } = await exportAndParse();

    await resetData(); // another browser: no data
    expect(listsCollection.size).toBe(0);
    await replaceAllData(backup);

    expect(storedLists()).toEqual(expect.arrayContaining(lists));
    expect(listsCollection.size).toBe(lists.length);
    expect(storedItems()).toEqual(expect.arrayContaining(items));
    expect(itemsCollection.size).toBe(items.length);
    expect(namesInOrder('2026-12-04')).toEqual(['Bread', 'Milk', 'Eggs']);
    // Persisted, not only in memory.
    expect(storedKeys('msm:lists')).toEqual(['2026-11-28', '2026-12-04']);
    expect(storedKeys('msm:items')).toHaveLength(4);
    expect(localStorage.getItem('msm:schemaVersion')).toBe('1');
  });

  it('replaces everything: lists and items missing from the file are deleted', async () => {
    await seedLists({ '2026-12-04': ['Old milk'], '2026-12-01': ['Old eggs'] });

    await replaceAllData({
      lists: [
        { id: '2026-12-04', uid: 'uid-2026-12-04', createdAt: '2026-12-04T08:00:00.000Z' },
        { id: '2026-10-10', uid: 'uid-2026-10-10', createdAt: '2026-10-10T08:00:00.000Z' },
      ],
      items: [
        {
          id: 'new-1',
          listId: '2026-12-04',
          name: 'New milk',
          checked: true,
          createdAt: '2026-12-04T09:00:00.000Z',
        },
      ],
    });

    expect(listIds()).toEqual(['2026-10-10', '2026-12-04']);
    expect(listsCollection.get('2026-12-04')?.createdAt).toBe('2026-12-04T08:00:00.000Z');
    expect(itemsCollection.toArray.map((item) => item.name)).toEqual(['New milk']);
    expect(storedKeys('msm:lists')).toEqual(['2026-10-10', '2026-12-04']);
    expect(storedKeys('msm:items')).toEqual(['new-1']);
  });

  it('importing a file with no lists empties the device', async () => {
    await seedLists({ '2026-12-04': ['Milk'] });

    await replaceAllData({ lists: [], items: [] });

    expect(listsCollection.size).toBe(0);
    expect(itemsCollection.size).toBe(0);
  });

  it('works with nothing on the device and nothing in the file', async () => {
    await expect(replaceAllData({ lists: [], items: [] })).resolves.toBeUndefined();
  });
});
