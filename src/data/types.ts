/** One shopping trip. The id IS the local date, which enforces one list per date (R2, D-06). */
export type ShoppingList = {
  id: string; // "YYYY-MM-DD", local time
  createdAt: string; // ISO timestamp
};

export type Item = {
  id: string; // crypto.randomUUID()
  listId: string; // ShoppingList.id
  name: string; // trimmed, original casing kept for display
  checked: boolean;
  createdAt: string; // ISO timestamp; items are shown newest first
};

/** A list with its item counts: one row of the history screen (R4). Derived, never stored. */
export type ListSummary = {
  id: string; // ShoppingList.id
  itemCount: number;
  checkedCount: number;
};
