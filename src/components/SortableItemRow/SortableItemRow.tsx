import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { ComponentProps } from 'react';
import { ItemRow } from '../ItemRow/ItemRow';
import styles from './SortableItemRow.module.css';

type SortableItemRowProps = Omit<
  ComponentProps<typeof ItemRow>,
  'handle' | 'ref' | 'style' | 'isDragging'
>;

/**
 * An `ItemRow` that can be dragged by its handle (R14). Must be inside `ListView`'s `DndContext` and
 * `SortableContext`. Keeping dnd-kit here leaves `ItemRow` presentational.
 */
export function SortableItemRow(props: SortableItemRowProps) {
  // `useSortable` registers the row under its id and returns what it needs: refs for the row and
  // the handle, the handle's listeners, and the row's current offset while something moves.
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: props.item.id });

  return (
    <ItemRow
      {...props}
      ref={setNodeRef}
      // `Translate`, not `Transform`: rows can have different heights (long names wrap), and a scale
      // would stretch them.
      style={{ transform: CSS.Translate.toString(transform), transition }}
      isDragging={isDragging}
      handle={
        <button
          // Listeners and attributes go on the handle only, so the rest of the row still ticks.
          // They come first, so our own type, class and label win over anything they set.
          {...attributes}
          {...listeners}
          ref={setActivatorNodeRef}
          type="button"
          className={styles.handle}
          aria-label={`Reorder ${props.item.name}`}
        >
          {/* A grip of six dots (⠿), the usual sign for "drag me". */}
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="9" cy="6" r="1.6" />
            <circle cx="15" cy="6" r="1.6" />
            <circle cx="9" cy="12" r="1.6" />
            <circle cx="15" cy="12" r="1.6" />
            <circle cx="9" cy="18" r="1.6" />
            <circle cx="15" cy="18" r="1.6" />
          </svg>
        </button>
      }
    />
  );
}
