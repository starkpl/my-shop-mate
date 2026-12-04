/** The comparison form of an item name: trimmed and lower-cased (D-04). Never shown to the user. */
export function normalizeItemName(name: string): string {
  return name.trim().toLowerCase();
}
