import type { Item } from '../../data/types';
import styles from './ItemRow.module.css';

type ItemRowProps = {
  item: Item;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
};

/** One item: tap the row (a label around a real checkbox) to tick it (R7), × to delete it (R8). */
export function ItemRow({ item, onToggle, onDelete }: ItemRowProps) {
  return (
    <li className={styles.row}>
      <label className={styles.label}>
        <input
          type="checkbox"
          className={styles.checkbox}
          checked={item.checked}
          onChange={() => onToggle(item.id)}
        />
        <span className={item.checked ? styles.checkedName : undefined}>{item.name}</span>
      </label>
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
