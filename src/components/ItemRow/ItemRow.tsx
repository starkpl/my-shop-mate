import type { CSSProperties, ReactNode, Ref } from 'react';
import type { Item } from '../../data/types';
import styles from './ItemRow.module.css';

type ItemRowProps = {
  item: Item;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  /**
   * Only on a previous list (R9): shows the copy button. `isOnCurrentList` switches it to the
   * "On list" state, where it does nothing (R10).
   */
  copy?: {
    isOnCurrentList: boolean;
    onCopy: (item: Item) => void;
  };
  /**
   * Only in the normal list view (R14): the drag handle, shown between Copy and delete. The props
   * below are for dragging too; `SortableItemRow` fills them all in, so `ItemRow` knows nothing about
   * dnd-kit.
   */
  handle?: ReactNode;
  /** The row element. In React 19 `ref` is a plain prop for function components. */
  ref?: Ref<HTMLLIElement>;
  /** The row's offset and slide animation while a drag is going on. */
  style?: CSSProperties;
  isDragging?: boolean;
};

/**
 * One item: tap the row (a label around a real checkbox) to tick it (R7), × to delete it (R8).
 * On a previous list it also has a Copy / "On list" button (R9, R10). With `reorder` it has a
 * drag handle (R14).
 */
export function ItemRow({
  item,
  onToggle,
  onDelete,
  copy,
  handle,
  ref,
  style,
  isDragging = false,
}: ItemRowProps) {
  return (
    <li
      ref={ref}
      style={style}
      className={isDragging ? `${styles.row} ${styles.dragging}` : styles.row}
    >
      <label className={styles.label}>
        <input
          type="checkbox"
          className={styles.checkbox}
          checked={item.checked}
          onChange={() => onToggle(item.id)}
        />
        <span className={item.checked ? styles.checkedName : undefined}>{item.name}</span>
      </label>
      {copy && (
        // One button for both states, so it keeps keyboard focus when it switches to "On list".
        // `aria-disabled` rather than `disabled`: a disabled button drops out of the Tab order, and
        // a screen reader user would never hear that the item is already on the list.
        <button
          type="button"
          className={copy.isOnCurrentList ? styles.onList : styles.copy}
          aria-disabled={copy.isOnCurrentList}
          // Each name starts with the visible text ("Copy", "On list"), so voice control users can
          // say what they see (WCAG 2.5.3 Label in Name).
          aria-label={
            copy.isOnCurrentList
              ? `On list: ${item.name} is already on current list`
              : `Copy ${item.name} to current list`
          }
          onClick={() => {
            if (!copy.isOnCurrentList) copy.onCopy(item);
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={copy.isOnCurrentList ? 2.6 : 2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {copy.isOnCurrentList ? (
              <path d="M5 12l5 5 9-10" />
            ) : (
              <>
                <rect x="8" y="8" width="12" height="12" rx="2" />
                <path d="M4 16V6a2 2 0 0 1 2-2h10" />
              </>
            )}
          </svg>
          {copy.isOnCurrentList ? 'On list' : 'Copy'}
        </button>
      )}
      {handle}
      <button
        type="button"
        className={styles.delete}
        aria-label={`Delete ${item.name}`}
        onClick={() => onDelete(item.id)}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </li>
  );
}
