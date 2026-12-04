import { describe, expect, it } from 'vitest';
import { isAlreadyOnList, normalizeItemName, orderForShopping } from './items';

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
