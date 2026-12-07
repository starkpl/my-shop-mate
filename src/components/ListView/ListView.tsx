import {
  type Announcements,
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  type UniqueIdentifier,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useId, useRef } from 'react';
import {
  addItem,
  copyItemToList,
  deleteItem,
  moveItem,
  renameItem,
  toggleItem,
  useAllItems,
  useListItems,
} from '../../data/items';
import type { Item } from '../../data/types';
import { isAlreadyOnList } from '../../lib/items';
import { suggestItemNames } from '../../lib/suggestions';
import { AddItemForm } from '../AddItemForm/AddItemForm';
import { SortableItemRow } from '../SortableItemRow/SortableItemRow';
import styles from './ListView.module.css';

/** Read once by screen readers when the handle gets focus (R14). */
const screenReaderInstructions = {
  draggable:
    'To reorder, press Space or Enter to pick the item up, the up and down arrow keys to move it, ' +
    'and Space or Enter again to drop it. Press Escape to cancel.',
};

// Both lines restrict a drag: up and down only, and never outside the list card.
const modifiers = [restrictToVerticalAxis, restrictToParentElement];

/**
 * Which row the dragged item is over. With a pointer, it's the row whose centre is nearest the
 * pointer, not the dragged row's own centre: the row stops at the card's edge, so the centre of a
 * tall row (a long name that wraps) could never get near the first or last row's, and it couldn't be
 * dropped there. The pointer itself isn't held back, so dragging past the edge reaches the end.
 * The keyboard has no pointer (`pointerCoordinates` is null) and moves row by row with the
 * centre-based check.
 */
const collisionDetection: CollisionDetection = (args) => {
  const pointer = args.pointerCoordinates;
  if (!pointer) return closestCenter(args);
  const { x, y } = pointer;
  const atPointer = { top: y, bottom: y, left: x, right: x, width: 0, height: 0 };
  return closestCenter({ ...args, collisionRect: atPointer });
};

type ListViewProps = {
  listId: string;
  /** The current (newest) list's id, or `undefined` while it's still loading. */
  currentListId: string | undefined;
};

/**
 * The body of a list: the add-item form, the progress line and the items, in list order.
 * Every item can be dragged by its handle to a new place (R14), and renamed with a long press or F2
 * (R15). On a previous list every item can
 * be copied to the current list (R9, R10).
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
  // Every item on every list: the history the add input suggests names from (R18).
  const allItems = useAllItems();

  // One hint for every row's checkbox (`aria-describedby`), rather than a copy in each row.
  const editHintId = useId();

  // Derived during render, not stored in state: it can never get out of sync with `items`.
  const checkedCount = items.filter((item) => item.checked).length;
  const summary =
    items.length === 0
      ? 'Nothing on this list yet'
      : `${checkedCount} of ${items.length} in the basket`;

  // Drag sources: a pointer (mouse, touch, pen) and the keyboard. The pointer must move a few pixels
  // first, so a plain tap on the handle doesn't count as a drag.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Screen-reader messages with the item's name and position, e.g. "Milk moved to position 2 of 5".
  // A ref, not state: it's only read inside dnd-kit's callbacks and must not cause a re-render.
  const justPickedUp = useRef(false);
  const nameOf = (id: UniqueIdentifier) => items.find((item) => item.id === id)?.name ?? 'Item';
  const positionOf = (id: UniqueIdentifier) =>
    `position ${items.findIndex((item) => item.id === id) + 1} of ${items.length}`;
  const announcements: Announcements = {
    onDragStart: ({ active }) => {
      justPickedUp.current = true;
      return `Picked up ${nameOf(active.id)}.`;
    },
    onDragOver: ({ active, over }) => {
      // Right after a pick-up, dnd-kit reports the item as over itself. Saying "moved to" then
      // would replace "Picked up" in the live region before it's read.
      const isFirst = justPickedUp.current;
      justPickedUp.current = false;
      if (!over || (isFirst && over.id === active.id)) return undefined;
      return `${nameOf(active.id)} moved to ${positionOf(over.id)}.`;
    },
    onDragEnd: ({ active, over }) =>
      over
        ? `${nameOf(active.id)} dropped at ${positionOf(over.id)}.`
        : `${nameOf(active.id)} dropped.`,
    onDragCancel: ({ active }) =>
      `Reorder cancelled. ${nameOf(active.id)} is back at ${positionOf(active.id)}.`,
  };

  // Saved once, on drop. Dropping on itself (`over` is the dragged item) writes nothing.
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || over.id === active.id) return;
    moveItem(
      listId,
      String(active.id),
      items.findIndex((item) => item.id === over.id),
    );
  };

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
        suggestFor={(query) => suggestItemNames(query, allItems, items)}
      />

      <p className={styles.summary}>{summary}</p>
      <p id={editHintId} className={styles.visuallyHidden}>
        Long press, or press F2, to edit the name.
      </p>

      {items.length > 0 && (
        // `DndContext` runs the drag (sensors, collisions, announcements); `SortableContext` tells
        // it the rows' ids in their current order, so the others can make room for the dragged row.
        <DndContext
          sensors={sensors}
          collisionDetection={collisionDetection}
          modifiers={modifiers}
          accessibility={{ announcements, screenReaderInstructions }}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={items} strategy={verticalListSortingStrategy}>
            <ul className={styles.list} aria-label="Items">
              {items.map((item) => (
                // `key` lets React match rows between renders (like trackBy in Angular).
                <SortableItemRow
                  key={item.id}
                  item={item}
                  onToggle={toggleItem}
                  onDelete={deleteItem}
                  onRename={renameItem}
                  editHintId={editHintId}
                  copy={copyProps(item)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </>
  );
}
