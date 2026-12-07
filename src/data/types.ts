/** One shopping trip. The id IS the local date, which enforces one list per date (R2, D-06). */
export type ShoppingList = {
  id: string; // "YYYY-MM-DD", local time; can change when an unstarted list moves to today (R17)
  /**
   * crypto.randomUUID(); never changes, for a future sync (D-33). Lists saved before slice 13 get
   * one on start (`ensureListUids` in src/data/lists.ts), so every list has one once the app runs.
   */
  uid: string;
  createdAt: string; // ISO timestamp
};

export type Item = {
  id: string; // crypto.randomUUID()
  listId: string; // ShoppingList.id
  name: string; // trimmed, original casing kept for display
  checked: boolean;
  createdAt: string; // ISO timestamp
  /**
   * Position in the list, lower first (R14, D-25). Optional: items saved before slice 11 have none
   * and fall back to newest first (see `itemSortKey` in src/lib/items.ts).
   */
  sortKey?: number;
};

/** A list with its item counts: one row of the history screen (R4). Derived, never stored. */
export type ListSummary = {
  id: string; // ShoppingList.id
  itemCount: number;
  checkedCount: number;
};

/** The colour theme (N5, D-17). Stored in localStorage `msm:theme`; missing or invalid = dark. */
export type Theme = 'dark' | 'light';
