import { describe, expect, it } from 'vitest';
import { formatListMeta, getCurrentListId, summarizeLists } from './lists';

const list = (id: string) => ({ id, createdAt: `${id}T08:00:00.000Z` });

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
