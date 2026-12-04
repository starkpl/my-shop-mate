import { describe, expect, it } from 'vitest';
import {
  editedName,
  isAlreadyOnList,
  itemSortKey,
  normalizeItemName,
  orderForShopping,
  sortItems,
  sortKeyForMove,
  sortKeyForTop,
} from './items';

describe('normalizeItemName', () => {
  it('trims and lower-cases', () => {
    expect(normalizeItemName('  Milk ')).toBe('milk');
  });

  it('lower-cases Polish letters', () => {
    expect(normalizeItemName('ŻÓŁTY SER')).toBe('żółty ser');
  });

  it('returns an empty string for whitespace only', () => {
    expect(normalizeItemName('   ')).toBe('');
  });
});

describe('isAlreadyOnList', () => {
  const items = (...names: string[]) => names.map((name) => ({ name }));

  it('is false for an empty list', () => {
    expect(isAlreadyOnList('Milk', [])).toBe(false);
  });

  it('matches an exact name', () => {
    expect(isAlreadyOnList('Milk', items('Bread', 'Milk'))).toBe(true);
  });

  it('ignores surrounding whitespace and case on both sides', () => {
    expect(isAlreadyOnList('Milk', items(' milk'))).toBe(true);
    expect(isAlreadyOnList('  MILK ', items('Milk'))).toBe(true);
  });

  it('ignores case in Polish letters', () => {
    expect(isAlreadyOnList('żółty ser', items('ŻÓŁTY SER'))).toBe(true);
  });

  it('does not match a different name', () => {
    expect(isAlreadyOnList('Milk', items('Milky Way', 'Oat milk'))).toBe(false);
  });

  it('counts checked items too', () => {
    const checkedMilk = {
      id: '1',
      listId: '2026-12-04',
      name: 'milk',
      checked: true,
      createdAt: '2026-12-04T08:00:00.000Z',
    };
    expect(isAlreadyOnList('Milk', [checkedMilk])).toBe(true);
  });
});

describe('orderForShopping', () => {
  const item = (id: string, checked = false) => ({ id, checked });
  const ids = (group: { id: string }[]) => group.map((each) => each.id);

  it('puts unticked items first and ticked items after, each in the original order', () => {
    const { toGet, inBasket } = orderForShopping([
      item('a', true),
      item('b'),
      item('c', true),
      item('d'),
      item('e'),
    ]);
    expect(ids(toGet)).toEqual(['b', 'd', 'e']);
    expect(ids(inBasket)).toEqual(['a', 'c']);
  });

  it('keeps items held on top (just ticked) at their original place in the top group', () => {
    const { toGet, inBasket } = orderForShopping(
      [item('a'), item('b', true), item('c', true), item('d')],
      { top: new Set(['b']) },
    );
    expect(ids(toGet)).toEqual(['a', 'b', 'd']);
    expect(ids(inBasket)).toEqual(['c']);
  });

  it('keeps items held at the bottom (just unticked) in the bottom group', () => {
    const { toGet, inBasket } = orderForShopping([item('a'), item('b'), item('c', true)], {
      bottom: new Set(['b']),
    });
    expect(ids(toGet)).toEqual(['a']);
    expect(ids(inBasket)).toEqual(['b', 'c']);
  });

  it('returns two empty groups for an empty list', () => {
    expect(orderForShopping([])).toEqual({ toGet: [], inBasket: [] });
  });

  it('puts everything in the bottom group when all items are ticked', () => {
    const { toGet, inBasket } = orderForShopping([item('a', true), item('b', true)]);
    expect(toGet).toEqual([]);
    expect(ids(inBasket)).toEqual(['a', 'b']);
  });

  it('returns the same item objects', () => {
    const milk = { id: 'm', checked: false, name: 'Milk' };
    expect(orderForShopping([milk]).toGet[0]).toBe(milk);
  });
});

describe('item order (R14, D-25)', () => {
  /** An item saved `secondsAgo` before a fixed time, with an optional `sortKey`. */
  const item = (id: string, secondsAgo: number, sortKey?: number) => ({
    id,
    createdAt: new Date(Date.UTC(2026, 11, 4, 18, 0, 0) - secondsAgo * 1000).toISOString(),
    ...(sortKey === undefined ? {} : { sortKey }),
  });
  const ids = (items: readonly { id: string }[]) => items.map(({ id }) => id);

  describe('itemSortKey', () => {
    it('uses the sortKey when there is one', () => {
      expect(itemSortKey(item('a', 0, 3.5))).toBe(3.5);
    });

    it('falls back to minus the creation time, so newer items get lower keys', () => {
      expect(itemSortKey(item('new', 0))).toBeLessThan(itemSortKey(item('old', 10)));
    });
  });

  describe('sortItems', () => {
    it('keeps legacy items (no sortKey) newest first', () => {
      const legacy = [item('old', 20), item('newest', 0), item('middle', 10)];
      expect(ids(sortItems(legacy))).toEqual(['newest', 'middle', 'old']);
    });

    it('sorts by sortKey, ascending, mixed with legacy items', () => {
      const legacyNewest = item('legacy', 0);
      const items = [item('b', 0, 2), item('a', 0, 1), legacyNewest];
      expect(ids(sortItems(items))).toEqual(['legacy', 'a', 'b']);
    });

    it('breaks ties by id, and does not change the input', () => {
      const items = [item('b', 0, 1), item('a', 0, 1)];
      expect(ids(sortItems(items))).toEqual(['a', 'b']);
      expect(ids(items)).toEqual(['b', 'a']);
    });
  });

  describe('sortKeyForTop', () => {
    it('is below every key in the list, including one moved to the top', () => {
      const items = [item('legacy', 0), item('moved', 30, itemSortKey(item('legacy', 0)) - 1)];
      const key = sortKeyForTop(items);
      expect(key).toBeLessThan(Math.min(...items.map(itemSortKey)));
      expect(ids(sortItems([...items, item('new', 0, key)]))[0]).toBe('new');
    });

    it('uses minus now for an empty list', () => {
      expect(sortKeyForTop([], 1_700_000_000_000)).toBe(-1_700_000_000_000);
    });
  });

  describe('sortKeyForMove', () => {
    const list = [item('a', 0, 10), item('b', 0, 20), item('c', 0, 30), item('d', 0, 40)];

    /** Applies the returned key and gives the new order. */
    const moveAndSort = (from: number, to: number) => {
      const key = sortKeyForMove(list, from, to);
      if (key === 'renumber') throw new Error('unexpected renumber');
      return ids(
        sortItems(
          list.map((other, index) => (index === from ? { ...other, sortKey: key } : other)),
        ),
      );
    };

    it('moves to the top: the first key − 1', () => {
      expect(sortKeyForMove(list, 2, 0)).toBe(9);
      expect(moveAndSort(2, 0)).toEqual(['c', 'a', 'b', 'd']);
    });

    it('moves to the bottom: the last key + 1', () => {
      expect(sortKeyForMove(list, 0, 3)).toBe(41);
      expect(moveAndSort(0, 3)).toEqual(['b', 'c', 'd', 'a']);
    });

    it('moves down into the middle: the midpoint of the new neighbours', () => {
      expect(sortKeyForMove(list, 0, 2)).toBe(35);
      expect(moveAndSort(0, 2)).toEqual(['b', 'c', 'a', 'd']);
    });

    it('moves up into the middle', () => {
      expect(sortKeyForMove(list, 3, 1)).toBe(15);
      expect(moveAndSort(3, 1)).toEqual(['a', 'd', 'b', 'c']);
    });

    it('a move to the same place keeps the key', () => {
      expect(sortKeyForMove(list, 1, 1)).toBe(20);
    });

    it('works between legacy items (no sortKey)', () => {
      const [newest, middle, old] = [item('newest', 0), item('middle', 10), item('old', 20)];
      const key = sortKeyForMove([newest, middle, old], 2, 1);
      expect(key).toBe((itemSortKey(newest) + itemSortKey(middle)) / 2);
    });

    it('asks to renumber when the midpoint cannot be told apart from a neighbour', () => {
      const low = -1_700_000_000_000;
      const crowded = [item('a', 0, low), item('b', 0, low + 2 ** -12), item('c', 0, 0)];
      expect(sortKeyForMove(crowded, 2, 1)).toBe('renumber');
    });

    it('runs out of precision only after many moves into the same gap near today’s keys', () => {
      // Legacy keys are about −1.7e12, where doubles are spaced 2^−12 apart: a 1 s gap can be
      // halved about 22 times. (Items added since slice 11 are only 1 apart: about 12.)
      let items = [item('a', 0), item('b', 1), item('c', 2)];
      let moves = 0;
      // Keep moving the last item between the first two.
      for (;;) {
        const ordered = sortItems(items);
        const key = sortKeyForMove(ordered, 2, 1);
        if (key === 'renumber') break;
        const movedId = ordered[2]?.id;
        items = items.map((other) => (other.id === movedId ? { ...other, sortKey: key } : other));
        moves += 1;
      }
      expect(moves).toBeGreaterThanOrEqual(20);
    });
  });
});

describe('editedName (R15)', () => {
  it('returns the new name, trimmed', () => {
    expect(editedName('Milk', '  Milk 2% ')).toBe('Milk 2%');
  });

  it('keeps the old name (undefined) for empty or whitespace-only input', () => {
    expect(editedName('Milk', '')).toBeUndefined();
    expect(editedName('Milk', '   ')).toBeUndefined();
  });

  it('writes nothing when the trimmed name is unchanged', () => {
    expect(editedName('Milk', 'Milk')).toBeUndefined();
    expect(editedName('Milk', ' Milk  ')).toBeUndefined();
  });

  it('counts a change of casing only as a real edit, shown as typed', () => {
    expect(editedName('milk', 'Milk')).toBe('Milk');
    expect(editedName('MILK', 'milk')).toBe('milk');
  });
});
