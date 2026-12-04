import { addItem, deleteItem, toggleItem, useListItems } from '../../data/items';
import { AddItemForm } from '../AddItemForm/AddItemForm';
import { ItemRow } from '../ItemRow/ItemRow';
import styles from './ListView.module.css';

type ListViewProps = {
  listId: string;
  /** Whether this is the current list. Previous lists get a quieter add form, as in the design. */
  isCurrent: boolean;
};

/** The body of a list: the add-item form, the progress line and the items, newest first. */
export function ListView({ listId, isCurrent }: ListViewProps) {
  // A live query: re-renders by itself whenever this list's items change.
  const items = useListItems(listId);

  // Derived during render, not stored in state: it can never get out of sync with `items`.
  const checkedCount = items.filter((item) => item.checked).length;
  const summary =
    items.length === 0
      ? 'Nothing on this list yet'
      : `${checkedCount} of ${items.length} in the basket`;

  return (
    <>
      <AddItemForm
        onAdd={(name) => addItem(listId, name)}
        variant={isCurrent ? 'primary' : 'outline'}
        placeholder={isCurrent ? 'Add an item…' : 'Add to this list…'}
      />

      <p className={styles.summary}>{summary}</p>

      {items.length > 0 && (
        <ul className={styles.list} aria-label="Items">
          {items.map((item) => (
            // `key` lets React match rows between renders (like trackBy in Angular).
            <ItemRow key={item.id} item={item} onToggle={toggleItem} onDelete={deleteItem} />
          ))}
        </ul>
      )}
    </>
  );
}
