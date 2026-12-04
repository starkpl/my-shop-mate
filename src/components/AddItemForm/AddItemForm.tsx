import { useState, type FormEvent } from 'react';
import styles from './AddItemForm.module.css';

type AddItemFormProps = {
  /** Called with the trimmed, non-empty name. */
  onAdd: (name: string) => void;
};

/** The "Add an item…" input. Enter or the + button submits; blank input is ignored (R6). */
export function AddItemForm({ onAdd }: AddItemFormProps) {
  // A controlled input: React state is the source of truth for the text, like [(ngModel)].
  const [name, setName] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the browser's full-page form submit
    const trimmed = name.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setName('');
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label htmlFor="new-item" className={styles.visuallyHidden}>
        Item name
      </label>
      <input
        id="new-item"
        className={styles.input}
        type="text"
        placeholder="Add an item…"
        autoComplete="off"
        enterKeyHint="done"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <button type="submit" className={styles.submit} aria-label="Add item">
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
    </form>
  );
}
