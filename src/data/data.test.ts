import { afterEach, describe, expect, it, vi } from 'vitest';
import { resetData } from '../test/resetData';
import { seedLists } from '../test/seed';
import { itemsCollection, listsCollection } from './collections';
import { addItem, copyItemToList, deleteItem, moveItem, renameItem, toggleItem } from './items';
import { sortItems } from '../lib/items';
import type { Item } from './types';
import { ensureList, listExists, loadCurrentListId, startTodayList } from './lists';

const storedItems = () => JSON.parse(localStorage.getItem('msm:items') ?? '{}');

/** A list's item names in list order (R14), as `useListItems` shows them. */
const namesInOrder = (listId: string) =>
  sortItems(itemsCollection.toArray.filter((item) => item.listId === listId)).map(
    (item) => item.name,
  );
const idOf = (name: string) => itemsCollection.toArray.find((item) => item.name === name)?.id ?? '';

describe('data layer', () => {
  afterEach(() => vi.useRealTimers());

  it('ensureList creates the list once and writes the schema version', async () => {
    await ensureList('2026-12-04');
    const first = listsCollection.get('2026-12-04');
    await ensureList('2026-12-04');

    expect(listsCollection.size).toBe(1);
    expect(listsCollection.get('2026-12-04')).toEqual(first);
    expect(localStorage.getItem('msm:schemaVersion')).toBe('1');
    expect(localStorage.getItem('msm:lists')).toContain('2026-12-04');
  });

  it('does not overwrite an existing schema version', async () => {
    localStorage.setItem('msm:schemaVersion', '7');
    await ensureList('2026-12-04');
    expect(localStorage.getItem('msm:schemaVersion')).toBe('7');
  });

  it("startTodayList creates today's list once and returns its id", async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 23, 30));
    await ensureList('2026-11-28');

    expect(await startTodayList()).toBe('2026-12-04');
    expect(await startTodayList()).toBe('2026-12-04');
    expect(listsCollection.size).toBe(2);
    expect(localStorage.getItem('msm:schemaVersion')).toBe('1');
  });

  it('loadCurrentListId returns the newest list, or undefined with none, and creates nothing', async () => {
    expect(await loadCurrentListId()).toBeUndefined();
    expect(listsCollection.size).toBe(0);

    await ensureList('2026-12-01');
    await ensureList('2026-11-28');
    expect(await loadCurrentListId()).toBe('2026-12-01');
    expect(listsCollection.size).toBe(2);
  });

  it('listExists tells known list ids from unknown ones', async () => {
    await ensureList('2026-12-01');
    expect(await listExists('2026-12-01')).toBe(true);
    expect(await listExists('2026-12-02')).toBe(false);
  });

  it('addItem trims the name, ignores blanks and persists', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 10, 0));
    addItem('2026-12-04', '  Milk ');
    addItem('2026-12-04', '   ');
    await vi.waitFor(() => expect(Object.keys(storedItems())).toHaveLength(1));

    const [item] = itemsCollection.toArray;
    expect(item).toMatchObject({ listId: '2026-12-04', name: 'Milk', checked: false });
    expect(item?.createdAt).toBe(new Date(2026, 11, 4, 10, 0).toISOString());
  });

  it('copyItemToList adds an unchecked copy with the trimmed name to the target list', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 10, 0));
    await seedLists({ '2026-11-28': [{ name: 'Oat milk', checked: true }], '2026-12-04': [] });
    const [source] = itemsCollection.toArray;
    expect(source).toBeDefined();

    expect(await copyItemToList({ name: '  Oat milk ' }, '2026-12-04')).toBe(true);

    const copies = itemsCollection.toArray.filter((item) => item.listId === '2026-12-04');
    expect(copies).toHaveLength(1);
    expect(copies).toMatchObject([
      {
        listId: '2026-12-04',
        name: 'Oat milk',
        checked: false,
        createdAt: new Date(2026, 11, 4, 10, 0).toISOString(),
      },
    ]);
    expect(copies[0]?.id).not.toBe(source?.id);
    // The original stays as it was.
    expect(itemsCollection.get(source?.id ?? '')).toMatchObject({
      name: 'Oat milk',
      checked: true,
    });
  });

  it('copyItemToList waits for the items to load before checking for duplicates', async () => {
    await seedLists({ '2026-12-01': ['Milk'] });
    // As on app start: the collection hasn't synced from storage yet, so it looks empty.
    await itemsCollection.cleanup();

    expect(await copyItemToList({ name: 'milk' }, '2026-12-01')).toBe(false);
    expect(itemsCollection.toArray.map((item) => item.name)).toEqual(['Milk']);
  });

  it('copyItemToList does nothing when the name is already on the target list, checked or not', async () => {
    await seedLists({
      '2026-12-01': [' milk', { name: 'BREAD', checked: true }],
      '2026-11-28': ['Milk', 'Bread', 'Eggs'],
    });

    expect(await copyItemToList({ name: 'Milk' }, '2026-12-01')).toBe(false);
    expect(await copyItemToList({ name: 'Bread' }, '2026-12-01')).toBe(false);
    // Only the target list counts: "Eggs" exists elsewhere but not on 2026-12-01.
    expect(await copyItemToList({ name: 'Eggs' }, '2026-12-01')).toBe(true);

    const names = itemsCollection.toArray
      .filter((item) => item.listId === '2026-12-01')
      .map((item) => item.name);
    expect(names.sort()).toEqual([' milk', 'BREAD', 'Eggs']);
  });

  it('resetData empties the collections, not only localStorage', async () => {
    await ensureList('2026-12-04');
    addItem('2026-12-04', 'Bread');
    await resetData();
    expect(listsCollection.size).toBe(0);
    expect(itemsCollection.size).toBe(0);
  });

  it('toggleItem flips checked and deleteItem removes the item', async () => {
    addItem('2026-12-04', 'Eggs');
    const id = itemsCollection.toArray[0]?.id ?? '';
    expect(id).not.toBe('');

    toggleItem(id);
    expect(itemsCollection.get(id)?.checked).toBe(true);
    toggleItem(id);
    expect(itemsCollection.get(id)?.checked).toBe(false);

    deleteItem(id);
    expect(itemsCollection.has(id)).toBe(false);
    await vi.waitFor(() => expect(storedItems()).toEqual({}));
  });

  it('a fresh start (page reload) reads the saved data back from localStorage', async () => {
    await ensureList('2026-12-04');
    addItem('2026-12-04', 'Milk');
    await vi.waitFor(() => expect(Object.keys(storedItems())).toHaveLength(1));

    // Re-import the modules, as a reload would: new collections that start from storage.
    vi.resetModules();
    const fresh = await import('./collections');
    await Promise.all([fresh.listsCollection.preload(), fresh.itemsCollection.preload()]);

    expect(fresh.listsCollection.has('2026-12-04')).toBe(true);
    expect(fresh.itemsCollection.toArray.map((item) => item.name)).toEqual(['Milk']);
    await Promise.all([fresh.listsCollection.cleanup(), fresh.itemsCollection.cleanup()]);
  });

  it('renameItem changes only the trimmed name: same id, checked state and position (R15)', async () => {
    await seedLists({ '2026-12-04': ['Milk', { name: 'Bread', checked: true }, 'Eggs'] });
    moveItem('2026-12-04', idOf('Eggs'), 0);
    // The stored fields only (the collection also adds virtual `$…` fields).
    const fields = (item: Item | undefined) =>
      item && {
        id: item.id,
        listId: item.listId,
        name: item.name,
        checked: item.checked,
        createdAt: item.createdAt,
        sortKey: item.sortKey,
      };
    const before = fields(itemsCollection.get(idOf('Bread')));

    renameItem(idOf('Bread'), '  Rye bread ');
    renameItem(idOf('Milk'), '   ');

    expect(fields(itemsCollection.get(before?.id ?? ''))).toEqual({ ...before, name: 'Rye bread' });
    expect(namesInOrder('2026-12-04')).toEqual(['Eggs', 'Milk', 'Rye bread']);

    // A reload reads the new name back from storage.
    await vi.waitFor(() => expect(localStorage.getItem('msm:items')).toContain('Rye bread'));
    vi.resetModules();
    const fresh = await import('./collections');
    await fresh.itemsCollection.preload();
    expect(fields(fresh.itemsCollection.get(before?.id ?? ''))).toEqual({
      ...before,
      name: 'Rye bread',
    });
    await fresh.itemsCollection.cleanup();
  });

  describe('item order (R14, D-25)', () => {
    it('items saved before slice 11 (no sortKey) keep newest-first order', async () => {
      await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs'] });
      expect(itemsCollection.toArray.every((item) => item.sortKey === undefined)).toBe(true);
      expect(namesInOrder('2026-12-04')).toEqual(['Milk', 'Bread', 'Eggs']);
    });

    it('moveItem writes only the moved item, and the order persists', async () => {
      await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs'] });
      moveItem('2026-12-04', idOf('Milk'), 2);

      expect(namesInOrder('2026-12-04')).toEqual(['Bread', 'Eggs', 'Milk']);
      await vi.waitFor(() => expect(localStorage.getItem('msm:items')).toContain('"sortKey"'));
      const keyed = itemsCollection.toArray.filter((item) => item.sortKey !== undefined);
      expect(keyed.map((item) => item.name)).toEqual(['Milk']);
    });

    it('moveItem to the same place, or out of range, writes nothing', async () => {
      await seedLists({ '2026-12-04': ['Milk', 'Bread'] });
      const before = localStorage.getItem('msm:items');
      const update = vi.spyOn(itemsCollection, 'update');

      moveItem('2026-12-04', idOf('Bread'), 1);
      // An index outside the list (e.g. the drop target vanished mid-drag) is ignored too.
      moveItem('2026-12-04', idOf('Bread'), -1);
      moveItem('2026-12-04', idOf('Bread'), 2);

      expect(update).not.toHaveBeenCalled();
      expect(localStorage.getItem('msm:items')).toBe(before);
    });

    it('moveItem renumbers the list when the keys are too close together', async () => {
      await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs'] });
      const low = -1_700_000_000_000;
      itemsCollection.update(idOf('Milk'), (draft) => {
        draft.sortKey = low;
      });
      itemsCollection.update(idOf('Bread'), (draft) => {
        draft.sortKey = low + 2 ** -12;
      });

      moveItem('2026-12-04', idOf('Eggs'), 1);

      expect(namesInOrder('2026-12-04')).toEqual(['Milk', 'Eggs', 'Bread']);
      expect(
        Object.fromEntries(itemsCollection.toArray.map((item) => [item.name, item.sortKey])),
      ).toEqual({ Milk: 0, Eggs: 1, Bread: 2 });
    });

    it('a new item and a copied item go to the top, even above an item dragged there', async () => {
      await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs'], '2026-11-28': ['Butter'] });
      moveItem('2026-12-04', idOf('Eggs'), 0);
      expect(namesInOrder('2026-12-04')).toEqual(['Eggs', 'Milk', 'Bread']);

      addItem('2026-12-04', 'Coffee');
      expect(namesInOrder('2026-12-04')).toEqual(['Coffee', 'Eggs', 'Milk', 'Bread']);

      expect(await copyItemToList({ name: 'Butter' }, '2026-12-04')).toBe(true);
      expect(namesInOrder('2026-12-04')).toEqual(['Butter', 'Coffee', 'Eggs', 'Milk', 'Bread']);
    });
  });
});
