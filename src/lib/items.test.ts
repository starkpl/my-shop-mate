import { describe, expect, it } from 'vitest';
import { isAlreadyOnList, normalizeItemName } from './items';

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
