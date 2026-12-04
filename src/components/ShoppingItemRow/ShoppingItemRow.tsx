import type { Item } from '../../data/types';
import styles from './ShoppingItemRow.module.css';

type ShoppingItemRowProps = {
  item: Item;
  onToggle: (id: string) => void;
};

/**
 * One item in shopping mode (R11): a larger row whose only action is ticking. There is
 * deliberately no delete or copy button, so nothing can be removed by accident in the shop.
 */
export function ShoppingItemRow({ item, onToggle }: ShoppingItemRowProps) {
  return (
    <li className={styles.row}>
      {/* The whole row is the label, so a tap anywhere on it toggles the real checkbox. */}
      <label className={styles.label}>
        <input
          type="checkbox"
          className={styles.checkbox}
          checked={item.checked}
          onChange={() => onToggle(item.id)}
        />
        <span className={item.checked ? styles.checkedName : styles.name}>{item.name}</span>
      </label>
    </li>
  );
}
