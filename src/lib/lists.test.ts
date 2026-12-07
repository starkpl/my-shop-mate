import { describe, expect, it } from 'vitest';
import {
  formatListMeta,
  getCurrentListId,
  listToMoveToToday,
  pathAfterListMove,
  summarizeLists,
} from './lists';

const list = (id: string) => ({ id, uid: `uid-${id}`, createdAt: `${id}T08:00:00.000Z` });

describe('getCurrentListId', () => {
  it('returns undefined when there are no lists', () => {
    expect(getCurrentListId([])).toBeUndefined();
  });

  it('returns the newest date, whatever the input order', () => {
    expect(getCurrentListId([list('2026-11-28'), list('2026-12-04'), list('2026-12-01')])).toBe(
      '2026-12-04',
    );
  });

  it('compares across years', () => {
    expect(getCurrentListId([list('2027-01-02'), list('2026-12-31')])).toBe('2027-01-02');
  });
});

const item = (listId: string, checked = false) => ({
  id: crypto.randomUUID(),
  listId,
  name: 'x',
  checked,
  createdAt: '2026-12-04T08:00:00.000Z',
});

describe('summarizeLists', () => {
  it('returns every list newest first with its item and checked counts', () => {
    const lists = [list('2026-11-28'), list('2026-12-04'), list('2026-12-01')];
    const items = [item('2026-12-04'), item('2026-12-04', true), item('2026-11-28', true)];

    expect(summarizeLists(lists, items)).toEqual([
      { id: '2026-12-04', itemCount: 2, checkedCount: 1 },
      { id: '2026-12-01', itemCount: 0, checkedCount: 0 },
      { id: '2026-11-28', itemCount: 1, checkedCount: 1 },
    ]);
  });

  it('ignores items whose list does not exist', () => {
    expect(summarizeLists([list('2026-12-04')], [item('2026-01-01')])).toEqual([
      { id: '2026-12-04', itemCount: 0, checkedCount: 0 },
    ]);
  });
});

describe('formatListMeta', () => {
  it('shows the item count and how many are in the basket', () => {
    expect(formatListMeta(6, 2)).toBe('6 items · 2 in the basket');
  });

  it('says "all" when every item is checked', () => {
    expect(formatListMeta(4, 4)).toBe('4 items · all in the basket');
  });

  it('uses the singular for one item', () => {
    expect(formatListMeta(1, 0)).toBe('1 item · 0 in the basket');
  });

  it('says so when the list is empty', () => {
    expect(formatListMeta(0, 0)).toBe('No items');
  });
});

describe('listToMoveToToday (R17)', () => {
  const today = '2026-12-12';

  it('moves a past current list with no checked item', () => {
    const lists = [list('2026-12-07')];
    expect(listToMoveToToday(lists, [item('2026-12-07'), item('2026-12-07')], today)).toBe(
      '2026-12-07',
    );
  });

  it('keeps a past current list with one checked item', () => {
    const lists = [list('2026-12-07')];
    expect(
      listToMoveToToday(lists, [item('2026-12-07'), item('2026-12-07', true)], today),
    ).toBeUndefined();
  });

  it('moves a list whose ticks were all undone: only checked items count, nothing is stored', () => {
    // Ticked then unticked leaves the same data as never ticked.
    const lists = [list('2026-12-07')];
    expect(listToMoveToToday(lists, [item('2026-12-07', false)], today)).toBe('2026-12-07');
  });

  it('moves an empty past list', () => {
    expect(listToMoveToToday([list('2026-12-07')], [], today)).toBe('2026-12-07');
  });

  it('keeps a list dated today', () => {
    expect(listToMoveToToday([list(today)], [], today)).toBeUndefined();
  });

  it('keeps a list dated in the future', () => {
    expect(listToMoveToToday([list('2026-12-20')], [], today)).toBeUndefined();
  });

  it('only considers the newest list: previous lists never move', () => {
    const lists = [list('2026-11-28'), list('2026-12-07')];
    // The newest is started, so nothing moves, though the older list has no checked item.
    expect(
      listToMoveToToday(lists, [item('2026-11-28'), item('2026-12-07', true)], today),
    ).toBeUndefined();
    // The newest isn't started: it moves, not the older one.
    expect(listToMoveToToday(lists, [item('2026-11-28', true)], today)).toBe('2026-12-07');
  });

  it('returns undefined with no lists', () => {
    expect(listToMoveToToday([], [], today)).toBeUndefined();
  });
});

describe('pathAfterListMove', () => {
  const from = '2026-12-07';
  const to = '2026-12-12';

  it("rewrites the moved list's page", () => {
    expect(pathAfterListMove('/lists/2026-12-07', from, to)).toBe('/lists/2026-12-12');
  });

  it("rewrites the moved list's shopping mode", () => {
    expect(pathAfterListMove('/lists/2026-12-07/shop', from, to)).toBe('/lists/2026-12-12/shop');
  });

  it("leaves another list's page alone", () => {
    expect(pathAfterListMove('/lists/2026-11-28', from, to)).toBeUndefined();
  });

  it('leaves All lists and the start page alone', () => {
    expect(pathAfterListMove('/lists', from, to)).toBeUndefined();
    expect(pathAfterListMove('/', from, to)).toBeUndefined();
  });
});
