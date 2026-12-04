import { describe, expect, it } from 'vitest';
import { normalizeItemName } from './items';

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
