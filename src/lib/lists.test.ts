import { describe, expect, it } from 'vitest';
import { getCurrentListId } from './lists';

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
