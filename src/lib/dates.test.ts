import { describe, expect, it } from 'vitest';
import { formatListDate, todayListId } from './dates';

describe('todayListId', () => {
  it('formats the local date as YYYY-MM-DD with zero padding', () => {
    expect(todayListId(new Date(2026, 0, 5, 12, 0))).toBe('2026-01-05');
  });

  it('uses the local date just before midnight, not the UTC date', () => {
    expect(todayListId(new Date(2026, 11, 4, 23, 59, 59))).toBe('2026-12-04');
  });

  it('uses the local date just after midnight, when UTC is still on the previous day', () => {
    const justAfterMidnight = new Date(2026, 11, 5, 0, 30);
    // Guards the test itself: the test time zone (vite.config.ts) is ahead of UTC.
    expect(justAfterMidnight.toISOString().slice(0, 10)).toBe('2026-12-04');
    expect(todayListId(justAfterMidnight)).toBe('2026-12-05');
  });

  it('switches to the next day just after local midnight', () => {
    expect(todayListId(new Date(2026, 11, 5, 0, 0, 1))).toBe('2026-12-05');
  });

  it('defaults to now', () => {
    const before = todayListId(new Date());
    const result = todayListId();
    // Allow for the test running exactly across midnight.
    expect([before, todayListId(new Date())]).toContain(result);
  });
});

describe('formatListDate', () => {
  it('shows weekday, day and short month', () => {
    expect(formatListDate('2026-12-04')).toBe('Fri 4 Dec');
  });

  it('reads the id as a local date (no UTC shift)', () => {
    expect(formatListDate('2026-01-01')).toBe('Thu 1 Jan');
  });
});
