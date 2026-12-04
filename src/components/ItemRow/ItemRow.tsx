import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import type { Item } from '../../data/types';
import { editedName } from '../../lib/items';
import styles from './ItemRow.module.css';
import { useLongPress } from './useLongPress';

type ItemRowProps = {
  item: Item;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  /** Called with the new, trimmed name, only when it differs from the old one (R15). */
  onRename: (id: string, name: string) => void;
  /** The id of the shared, visually hidden "how to edit" hint, read with the checkbox (R15). */
  editHintId: string;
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
 * On a previous list it also has a Copy / "On list" button (R9, R10). With `handle` it has a
 * drag handle (R14). A long press on the label, or F2 on the checkbox, edits the name in place (R15).
 */
export function ItemRow({
  item,
  onToggle,
  onDelete,
  onRename,
  editHintId,
  copy,
  handle,
  ref,
  style,
  isDragging = false,
}: ItemRowProps) {
  // The edit state is local to the row (no global state): `null` while not editing, otherwise the
  // text in the edit input, which is a controlled input like AddItemForm's.
  const [draft, setDraft] = useState<string | null>(null);
  const isEditing = draft !== null;
  // Touch only: the input waits for the finger to lift before it takes focus (see `startEditing`).
  const [focusOnRelease, setFocusOnRelease] = useState(false);

  // A ref changes at once, while state changes only on the next render. When Enter or Escape ends
  // the edit, the input is removed and may still fire a blur, with the old render's handler that
  // sees the old `draft`. The ref tells it the edit is already over, so nothing is saved twice.
  const editing = useRef(false);
  const startedWithKeyboard = useRef(false);
  const checkboxRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function startEditing(how: 'keyboard' | 'touch' | 'pointer') {
    if (editing.current) return;
    editing.current = true;
    startedWithKeyboard.current = how === 'keyboard';
    // iOS opens the keyboard only for focus inside a user gesture (a tap), and a timer firing
    // isn't one. So with touch the input appears now and is focused when the finger lifts.
    setFocusOnRelease(how === 'touch');
    setDraft(item.name);
  }

  /**
   * Ends the edit. `restoreFocus`: for Enter and Escape, which remove the input from under the focus.
   * A blur doesn't, because focus has already moved where the user chose.
   */
  function finishEditing(save: boolean, restoreFocus = false) {
    if (!editing.current) return;
    editing.current = false;
    // A touch long press may end without a click; one left over must not swallow a later tick.
    longPress.swallowClick();
    if (save && draft !== null) {
      const name = editedName(item.name, draft);
      if (name !== undefined) onRename(item.id, name);
    }
    setDraft(null);
    setFocusOnRelease(false);
    // Back to where a keyboard user was. With touch or a mouse, nothing needs focus.
    if (restoreFocus && startedWithKeyboard.current) checkboxRef.current?.focus();
  }

  const longPress = useLongPress((pointerType) =>
    startEditing(pointerType === 'touch' ? 'touch' : 'pointer'),
  );

  // After a touch long press, focus the input when the finger lifts: a user gesture, so iOS opens
  // the keyboard. On `document`, a real side effect outside React: the name under the finger is
  // gone, so the release can land on any element, even another row.
  useEffect(() => {
    if (!focusOnRelease) return;
    const focusInput = () => {
      setFocusOnRelease(false);
      inputRef.current?.focus();
    };
    document.addEventListener('pointerup', focusInput);
    document.addEventListener('pointercancel', focusInput);
    return () => {
      document.removeEventListener('pointerup', focusInput);
      document.removeEventListener('pointercancel', focusInput);
    };
  }, [focusOnRelease]);

  return (
    <li
      ref={ref}
      style={style}
      className={isDragging ? `${styles.row} ${styles.dragging}` : styles.row}
    >
      {/* The label and its checkbox stay mounted while editing, so the checkbox keeps its place and
          its focus, and the row doesn't jump. Only the name is swapped for the edit form. */}
      <label
        className={isEditing ? styles.labelEditing : styles.label}
        {...longPress.handlers}
        onClick={(event) => {
          // The click after a long press, on the name or around the checkbox: cancelled, so the
          // label doesn't pass it on to the checkbox (R7). A click straight on the checkbox is
          // handled in its onChange: cancelling a checkbox's click confuses React's controlled
          // input, which restores the value itself.
          if (event.target !== checkboxRef.current && longPress.swallowClick()) {
            event.preventDefault();
          }
        }}
      >
        <input
          ref={checkboxRef}
          type="checkbox"
          className={styles.checkbox}
          checked={item.checked}
          // While editing, the label has no text left to name the checkbox.
          aria-label={isEditing ? item.name : undefined}
          aria-describedby={isEditing ? undefined : editHintId}
          onChange={() => {
            // The click after a long press, straight on the checkbox, doesn't tick (R7). React then
            // puts the box back as `checked` says, as it does for any controlled input.
            if (longPress.swallowClick()) return;
            onToggle(item.id);
          }}
          onKeyDown={(event) => {
            if (event.key !== 'F2') return;
            event.preventDefault();
            startEditing('keyboard');
          }}
        />
        {!isEditing && (
          <span className={item.checked ? styles.checkedName : undefined}>{item.name}</span>
        )}
      </label>
      {isEditing && (
        <form
          className={styles.editForm}
          onSubmit={(event) => {
            event.preventDefault(); // stop the browser's full-page form submit
            finishEditing(true, true);
          }}
        >
          <input
            ref={inputRef}
            className={styles.editInput}
            type="text"
            aria-label={`Edit ${item.name}`}
            autoComplete="off"
            enterKeyHint="done"
            value={draft}
            // React focuses the input when it appears (`autoFocus`), except after a touch long press.
            autoFocus={!focusOnRelease}
            onFocus={(event) => {
              // The caret goes to the end of the name, ready to add to it.
              const end = event.currentTarget.value.length;
              event.currentTarget.setSelectionRange(end, end);
            }}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => finishEditing(true)}
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return;
              event.preventDefault();
              finishEditing(false, true);
            }}
          />
        </form>
      )}
      {!isEditing && copy && (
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
      {!isEditing && handle}
      {!isEditing && (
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
      )}
    </li>
  );
}
