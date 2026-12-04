import { addItem, copyItemToList, deleteItem, toggleItem, useListItems } from '../../data/items';
import type { Item } from '../../data/types';
import { isAlreadyOnList } from '../../lib/items';
import { AddItemForm } from '../AddItemForm/AddItemForm';
import { ItemRow } from '../ItemRow/ItemRow';
import styles from './ListView.module.css';

type ListViewProps = {
  listId: string;
  /** The current (newest) list's id, or `undefined` while it's still loading. */
  currentListId: string | undefined;
};

/**
 * The body of a list: the add-item form, the progress line and the items, newest first.
 * On a previous list every item can be copied to the current list (R9, R10).
 */
export function ListView({ listId, currentListId }: ListViewProps) {
  const isCurrent = listId === currentListId;
  // Copy target: only on a previous list, and only once we know which list is current.
  const copyTargetId = isCurrent ? undefined : currentListId;

  // Live queries: each re-renders this component by itself whenever its items change.
  const items = useListItems(listId);
  // The current list's items, so each Copy button knows if its item is already there. With no
  // target (we are on the current list) this query is switched off and returns [].
  const currentItems = useListItems(copyTargetId);

  // Derived during render, not stored in state: it can never get out of sync with `items`.
  const checkedCount = items.filter((item) => item.checked).length;
  const summary =
    items.length === 0
      ? 'Nothing on this list yet'
      : `${checkedCount} of ${items.length} in the basket`;

  const copyProps = (item: Item) =>
    copyTargetId === undefined
      ? undefined
      : {
          isOnCurrentList: isAlreadyOnList(item.name, currentItems),
          onCopy: (toCopy: Item) => void copyItemToList(toCopy, copyTargetId),
        };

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
            <ItemRow
              key={item.id}
              item={item}
              onToggle={toggleItem}
              onDelete={deleteItem}
              copy={copyProps(item)}
            />
          ))}
        </ul>
      )}
    </>
  );
}
