import { describe, expect, it } from 'vitest';
import { foldForSearch, suggestItemNames } from './suggestions';

describe('foldForSearch', () => {
  it('lower-cases', () => {
    expect(foldForSearch('MLEKO')).toBe('mleko');
  });

  it('removes Polish accents, including ł, in both cases', () => {
    expect(foldForSearch('Zażółć gęślą jaźń')).toBe('zazolc gesla jazn');
    expect(foldForSearch('ŁOSOŚ')).toBe('losos');
  });

  it('keeps spaces and punctuation', () => {
    expect(foldForSearch('Coca-Cola (0,5 l)')).toBe('coca-cola (0,5 l)');
  });
});

describe('suggestItemNames', () => {
  /** Items with distinct `createdAt`, given oldest first. */
  const history = (...names: string[]) =>
    names.map((name, index) => ({
      name,
      createdAt: new Date(Date.UTC(2026, 11, 1, 12, index)).toISOString(),
    }));

  it('matches the start of the name, ignoring case', () => {
    expect(suggestItemNames('mle', history('Mleko', 'Chleb'), [])).toEqual(['Mleko']);
    expect(suggestItemNames('MLE', history('mleko'), [])).toEqual(['mleko']);
  });

  it('ignores accents on either side', () => {
    const all = history('Ser żółty', 'Łosoś');
    expect(suggestItemNames('zol', all, [])).toEqual(['Ser żółty']);
    expect(suggestItemNames('ŻÓŁ', all, [])).toEqual(['Ser żółty']);
    expect(suggestItemNames('los', all, [])).toEqual(['Łosoś']);
    expect(suggestItemNames('ŁOS', all, [])).toEqual(['Łosoś']);
  });

  it('matches the start of any word, but not the middle of one', () => {
    const all = history('Oat milk', 'Coca-Cola');
    expect(suggestItemNames('milk', all, [])).toEqual(['Oat milk']);
    expect(suggestItemNames('ilk', all, [])).toEqual([]);
    expect(suggestItemNames('cola', all, [])).toEqual(['Coca-Cola']);
  });

  it('finds a later word start when the first occurrence is mid-word', () => {
    expect(suggestItemNames('ma', history('Salami mascarpone'), [])).toEqual(['Salami mascarpone']);
  });

  it('matches a multi-word query from a word start', () => {
    const all = history('Oat milk', 'Oat flakes');
    expect(suggestItemNames('oat m', all, [])).toEqual(['Oat milk']);
    expect(suggestItemNames('  oat m ', all, [])).toEqual(['Oat milk']);
    expect(suggestItemNames('at m', all, [])).toEqual([]);
  });

  it('suggests nothing for a blank query', () => {
    expect(suggestItemNames('', history('Milk'), [])).toEqual([]);
    expect(suggestItemNames('   ', history('Milk'), [])).toEqual([]);
  });

  it('leaves out names already on the list, by R10 (trim, case, checked items count)', () => {
    const all = history('milk', 'Mleko', 'Masło');
    expect(suggestItemNames('m', all, [{ name: ' Milk' }, { name: 'MASŁO' }])).toEqual(['Mleko']);
  });

  it('keeps an accent variant that R10 sees as a different name', () => {
    expect(suggestItemNames('zol', history('Zolty'), [{ name: 'Żółty' }])).toEqual(['Zolty']);
  });

  it('suggests each name once, in the casing of its newest occurrence', () => {
    expect(suggestItemNames('mi', history('milk', 'MILK', ' Milk '), [])).toEqual(['Milk']);
  });

  it('puts the most recently added names first, by their newest occurrence', () => {
    const all = history('Mleko', 'Masło', 'Miód', 'mleko');
    expect(suggestItemNames('m', all, [])).toEqual(['mleko', 'Miód', 'Masło']);
  });

  it('returns at most 5 by default, or `limit`', () => {
    const all = history('M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7');
    expect(suggestItemNames('m', all, [])).toEqual(['M7', 'M6', 'M5', 'M4', 'M3']);
    expect(suggestItemNames('m', all, [], 2)).toEqual(['M7', 'M6']);
  });

  it('suggests nothing with no history', () => {
    expect(suggestItemNames('m', [], [])).toEqual([]);
  });
});
