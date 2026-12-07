import type { Item } from '../data/types';
import { isAlreadyOnList, normalizeItemName } from './items';

/**
 * The search form of a text (R18, D-34): lower-cased, with accents removed, so `ŻÓŁTY` and `zolty`
 * compare equal. NFD splits a letter from its accent, which is then dropped; `ł` has no such split,
 * so it's mapped to `l` by hand. Only for matching: names are always shown as stored.
 */
export function foldForSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/ł/g, 'l');
}

/** A letter or digit, in any script. Anything else (a space, a hyphen, a bracket) ends a word. */
const wordCharacter = /[\p{L}\p{N}]/u;

/**
 * Whether `query` (already folded) starts at the start of a word in `name` (already folded): at the
 * very start, or right after a character that isn't a letter or digit. So "milk" finds "oat milk"
 * and "coca-cola" finds "cola", but "ilk" finds nothing.
 */
function startsAWord(name: string, query: string): boolean {
  for (let index = name.indexOf(query); index !== -1; index = name.indexOf(query, index + 1)) {
    const before = name[index - 1];
    if (before === undefined || !wordCharacter.test(before)) return true;
  }
  return false;
}

/**
 * Names to suggest while typing `query` into a list's add input (R18, D-34): names of items in
 * `allItems` (every list), minus those already among `listItems` by R10's rule. Matches the trimmed
 * query at the start of any word, ignoring case and accents. One entry per normalized name, in the
 * casing of its newest occurrence; newest first; at most `limit`. A blank query suggests nothing.
 */
export function suggestItemNames(
  query: string,
  allItems: readonly Pick<Item, 'name' | 'createdAt'>[],
  listItems: readonly Pick<Item, 'name'>[],
  limit = 5,
): string[] {
  const folded = foldForSearch(query.trim());
  if (!folded) return [];

  // The newest occurrence of each name, keyed by its comparison form (D-04).
  const newest = new Map<string, Pick<Item, 'name' | 'createdAt'>>();
  for (const item of allItems) {
    const key = normalizeItemName(item.name);
    const seen = newest.get(key);
    // ISO timestamps compare correctly as strings.
    if (seen === undefined || item.createdAt > seen.createdAt) newest.set(key, item);
  }

  return [...newest.values()]
    .filter(
      (item) =>
        startsAWord(foldForSearch(item.name), folded) && !isAlreadyOnList(item.name, listItems),
    )
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))
    .slice(0, limit)
    .map((item) => item.name.trim());
}
