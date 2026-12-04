import { addItem, deleteItem, toggleItem, useListItems } from '../../data/items';
import { formatListDate, todayListId } from '../../lib/dates';
import { AddItemForm } from '../AddItemForm/AddItemForm';
import { ItemRow } from '../ItemRow/ItemRow';
import styles from './ListView.module.css';

type ListViewProps = {
  listId: string;
};

/** One shopping list: its date, the add-item form and the items, newest first. */
export function ListView({ listId }: ListViewProps) {
  // A live query: re-renders by itself whenever this list's items change.
  const items = useListItems(listId);

  // Derived during render, not stored in state: it can never get out of sync with `items`.
  const checkedCount = items.filter((item) => item.checked).length;
  const summary =
    items.length === 0
      ? 'Nothing on this list yet'
      : `${checkedCount} of ${items.length} in the basket`;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        {listId === todayListId() && <p className={styles.eyebrow}>Today</p>}
        <h1>{formatListDate(listId)}</h1>
      </header>

      <AddItemForm onAdd={(name) => addItem(listId, name)} />

      <p className={styles.summary}>{summary}</p>

      {items.length > 0 && (
        <ul className={styles.list} aria-label="Items">
          {items.map((item) => (
            // `key` lets React match rows between renders (like trackBy in Angular).
            <ItemRow key={item.id} item={item} onToggle={toggleItem} onDelete={deleteItem} />
          ))}
        </ul>
      )}
    </main>
  );
}
