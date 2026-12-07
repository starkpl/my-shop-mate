import { useId, useState, type FormEvent, type KeyboardEvent } from 'react';
import styles from './AddItemForm.module.css';

type AddItemFormProps = {
  /** Called with the trimmed, non-empty name: the typed text, or a picked suggestion. */
  onAdd: (name: string) => void;
  /** `primary`: accent + button (current list). `outline`: quieter button (previous lists). */
  variant: 'primary' | 'outline';
  placeholder: string;
  /**
   * Names to suggest for the typed text (R18). Without it, the input has no suggestions and no
   * combobox semantics.
   */
  suggestFor?: (query: string) => string[];
};

/**
 * The add-item input. Enter or the + button submits; blank input is ignored (R6).
 * With `suggestFor`, it's an ARIA 1.2 combobox with list autocomplete (R18, D-34): matching names
 * show in a list under the input, and tapping one (or picking it with the arrow keys and Enter)
 * adds it straight away, keeping focus in the input.
 */
export function AddItemForm({ onAdd, variant, placeholder, suggestFor }: AddItemFormProps) {
  // A controlled input: React state is the source of truth for the text, like [(ngModel)].
  const [name, setName] = useState('');
  // Whether the suggestions may show. Closed by Escape, blur and an add; opened again by typing.
  const [isOpen, setIsOpen] = useState(false);
  // The option picked with the arrow keys, or -1 for none.
  const [activeIndex, setActiveIndex] = useState(-1);
  // Unique ids per component instance, so the label and the listbox still point at the right
  // elements if the form is ever rendered twice (a hard-coded id would be duplicated).
  const inputId = useId();
  const listboxId = useId();

  // Derived during render from the text (and the history behind `suggestFor`), never stored: they
  // can't get out of sync. A blank input suggests nothing, so it closes the list by itself.
  const suggestions = suggestFor && name.trim() ? suggestFor(name) : [];
  const isExpanded = isOpen && suggestions.length > 0;
  // The history can change under an open list (another tab adds an item), so check the index.
  const active = isExpanded && activeIndex < suggestions.length ? activeIndex : -1;
  const optionId = (index: number) => `${listboxId}-option-${index}`;

  function add(text: string) {
    onAdd(text);
    setName('');
    setIsOpen(false);
    setActiveIndex(-1);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the browser's full-page form submit
    const trimmed = name.trim();
    if (!trimmed) return;
    add(trimmed);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // While an input method is composing text (e.g. a CJK keyboard), the arrows and Enter are its own.
    if (event.nativeEvent.isComposing || suggestions.length === 0) return;
    const last = suggestions.length - 1;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault(); // don't move the text cursor
        const down = event.key === 'ArrowDown';
        // From no active option, ArrowDown goes to the first and ArrowUp to the last; both wrap.
        const next =
          active === -1
            ? down
              ? 0
              : last
            : (active + (down ? 1 : -1) + suggestions.length) % suggestions.length;
        setIsOpen(true);
        setActiveIndex(next);
        break;
      }
      case 'Enter': {
        const picked = suggestions[active];
        if (picked === undefined) return; // no active option: the form submits the typed text
        event.preventDefault();
        add(picked);
        break;
      }
      case 'Escape':
        if (!isExpanded) return;
        event.preventDefault();
        setIsOpen(false);
        setActiveIndex(-1);
        break;
    }
  }

  // ARIA 1.2 combobox attributes, only when there's something to suggest from.
  const comboboxProps =
    suggestFor &&
    ({
      role: 'combobox',
      'aria-autocomplete': 'list',
      'aria-expanded': isExpanded,
      'aria-controls': listboxId,
      'aria-activedescendant': active === -1 ? undefined : optionId(active),
    } as const);

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label htmlFor={inputId} className={styles.visuallyHidden}>
        Item name
      </label>
      <div className={styles.field}>
        <input
          id={inputId}
          className={styles.input}
          type="text"
          placeholder={placeholder}
          autoComplete="off"
          enterKeyHint="done"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            setIsOpen(false);
            setActiveIndex(-1);
          }}
          {...comboboxProps}
        />
        {/* Always rendered with suggestions, so `aria-controls` points at a real element. */}
        {suggestFor && (
          <ul
            id={listboxId}
            className={styles.listbox}
            role="listbox"
            aria-label="Suggestions"
            hidden={!isExpanded}
          >
            {isExpanded &&
              suggestions.map((suggestion, index) => (
                <li
                  key={suggestion}
                  id={optionId(index)}
                  className={styles.option}
                  role="option"
                  aria-selected={index === active}
                  // Pressing an option would move focus away from the input, which closes the
                  // phone's keyboard. Cancelling the press keeps focus where it is; the click
                  // still fires and adds.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => add(suggestion)}
                >
                  {suggestion}
                </li>
              ))}
          </ul>
        )}
      </div>
      <button type="submit" className={styles[variant]} aria-label="Add item">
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
