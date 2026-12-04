import { afterEach, describe, expect, it, vi } from 'vitest';
import { resetData } from '../test/resetData';
import { itemsCollection, listsCollection } from './collections';
import { addItem, deleteItem, toggleItem } from './items';
import { ensureList } from './lists';

const storedItems = () => JSON.parse(localStorage.getItem('msm:items') ?? '{}');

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

  it('addItem trims the name, ignores blanks and persists', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 10, 0));
    addItem('2026-12-04', '  Milk ');
    addItem('2026-12-04', '   ');
    await vi.waitFor(() => expect(Object.keys(storedItems())).toHaveLength(1));

    const [item] = itemsCollection.toArray;
    expect(item).toMatchObject({ listId: '2026-12-04', name: 'Milk', checked: false });
    expect(item.createdAt).toBe(new Date(2026, 11, 4, 10, 0).toISOString());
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
    const [{ id }] = itemsCollection.toArray;

    toggleItem(id);
    expect(itemsCollection.get(id)?.checked).toBe(true);
    toggleItem(id);
    expect(itemsCollection.get(id)?.checked).toBe(false);

    deleteItem(id);
    expect(itemsCollection.has(id)).toBe(false);
    await vi.waitFor(() => expect(storedItems()).toEqual({}));
  });
});
