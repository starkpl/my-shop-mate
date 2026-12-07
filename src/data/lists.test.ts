import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sortItems } from '../lib/items';
import { seedLists } from '../test/seed';
import { itemsCollection, listsCollection } from './collections';
import { toggleItem } from './items';
import type { ShoppingList } from './types';
import { ensureList, ensureListUids, moveCurrentListToToday, prepareListsForStart } from './lists';

/** A list's items in list order, with the fields the move must keep. */
const itemsOf = (listId: string) =>
  sortItems(itemsCollection.toArray.filter((item) => item.listId === listId)).map(
    ({ id, name, checked, createdAt }) => ({ id, name, checked, createdAt }),
  );

/** Saves lists as an older version of the app left them: without a `uid`. */
async function storeOldLists(ids: string[]) {
  const lists = ids.map((id) => ({ id, createdAt: `${id}T08:00:00.000Z` }));
  // The type requires `uid`; the point is a list saved before it existed.
  await listsCollection.insert(lists as ShoppingList[]).when('settled');
}

describe('a stable list uid (D-33)', () => {
  it('a new list gets a uid', async () => {
    await ensureList('2026-12-04');
    await ensureList('2026-12-05');

    const [first, second] = listsCollection.toArray.map((list) => list.uid);
    expect(first).toEqual(expect.any(String));
    expect(first).not.toBe('');
    expect(second).not.toBe(first);
  });

  it('ensureListUids gives lists without one a unique uid, and keeps existing ones', async () => {
    await ensureList('2026-12-04');
    const kept = listsCollection.get('2026-12-04')?.uid;
    await storeOldLists(['2026-11-20', '2026-11-28']);
    expect(listsCollection.get('2026-11-20')?.uid).toBeUndefined();

    await ensureListUids();

    const uids = listsCollection.toArray.map((list) => list.uid);
    expect(uids).toHaveLength(3);
    expect(new Set(uids).size).toBe(3);
    expect(uids.every((uid) => typeof uid === 'string' && uid !== '')).toBe(true);
    expect(listsCollection.get('2026-12-04')?.uid).toBe(kept);
    // Saved, not only in memory.
    expect(localStorage.getItem('msm:lists')).toContain(listsCollection.get('2026-11-20')?.uid);
  });

  it('ensureListUids writes nothing when every list has one', async () => {
    await ensureList('2026-12-04');
    const setItem = vi.spyOn(localStorage, 'setItem');

    await ensureListUids();

    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });
});

describe('moveCurrentListToToday (R17)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('moves an unstarted past list to today, with its uid, createdAt and items in order', async () => {
    await seedLists({ '2026-11-28': ['Bread'], '2026-12-07': ['Milk', 'Eggs', 'Coffee'] });
    toggleItem(itemsCollection.toArray.find((item) => item.name === 'Eggs')?.id ?? '');
    toggleItem(itemsCollection.toArray.find((item) => item.name === 'Eggs')?.id ?? '');
    const old = listsCollection.get('2026-12-07');
    const oldItems = itemsOf('2026-12-07');

    expect(await moveCurrentListToToday()).toEqual({ from: '2026-12-07', to: '2026-12-12' });

    expect(listsCollection.has('2026-12-07')).toBe(false);
    expect(listsCollection.get('2026-12-12')).toEqual(
      expect.objectContaining({ id: '2026-12-12', uid: old?.uid, createdAt: old?.createdAt }),
    );
    expect(itemsOf('2026-12-12')).toEqual(oldItems);
    expect(itemsOf('2026-12-07')).toEqual([]);
    // The previous list is untouched.
    expect(itemsOf('2026-11-28').map((item) => item.name)).toEqual(['Bread']);
    // Saved, not only in memory.
    const stored = localStorage.getItem('msm:lists') ?? '';
    expect(stored).toContain('2026-12-12');
    expect(stored).not.toContain('"2026-12-07"');
    expect(localStorage.getItem('msm:items')).not.toContain('2026-12-07');
  });

  it('a second call writes nothing', async () => {
    await seedLists({ '2026-12-07': ['Milk'] });
    await moveCurrentListToToday();
    const setItem = vi.spyOn(localStorage, 'setItem');

    expect(await moveCurrentListToToday()).toBeUndefined();

    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });

  it('two calls at once move the list only once', async () => {
    await seedLists({ '2026-12-07': ['Milk'] });

    const results = await Promise.all([moveCurrentListToToday(), moveCurrentListToToday()]);

    expect(results.filter((result) => result !== undefined)).toHaveLength(1);
    expect(listsCollection.toArray.map((list) => list.id)).toEqual(['2026-12-12']);
  });

  it('moves an empty list', async () => {
    await seedLists({ '2026-12-07': [] });
    expect(await moveCurrentListToToday()).toEqual({ from: '2026-12-07', to: '2026-12-12' });
    expect(listsCollection.toArray.map((list) => list.id)).toEqual(['2026-12-12']);
  });

  it('leaves a started list, and a list dated today, as they are', async () => {
    await seedLists({ '2026-12-07': ['Milk', { name: 'Eggs', checked: true }] });
    expect(await moveCurrentListToToday()).toBeUndefined();
    expect(listsCollection.has('2026-12-07')).toBe(true);

    await seedLists({ '2026-12-12': [] });
    expect(await moveCurrentListToToday()).toBeUndefined();
    expect(listsCollection.size).toBe(2);
  });
});

describe('prepareListsForStart', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('backfills uids, moves the list and returns the rewritten path', async () => {
    await storeOldLists(['2026-12-07']);

    expect(await prepareListsForStart('/lists/2026-12-07/shop')).toBe('/lists/2026-12-12/shop');

    expect(listsCollection.get('2026-12-12')?.uid).toEqual(expect.any(String));
  });

  it('returns undefined when the path is another page, or nothing moved', async () => {
    await seedLists({ '2026-12-07': [] });
    expect(await prepareListsForStart('/lists')).toBeUndefined();
    expect(await prepareListsForStart('/lists/2026-12-12')).toBeUndefined();
  });

  it('logs a storage error and resolves, leaving the data as it is', async () => {
    await seedLists({ '2026-12-07': ['Milk'] });
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const setItem = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });

    expect(await prepareListsForStart('/lists/2026-12-07')).toBeUndefined();

    setItem.mockRestore();
    expect(error).toHaveBeenCalled();
    error.mockRestore();
    expect(listsCollection.toArray.map((list) => list.id)).toEqual(['2026-12-07']);
    expect(itemsOf('2026-12-07').map((item) => item.name)).toEqual(['Milk']);
  });
});
