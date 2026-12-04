import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';

/** How long the pointer must stay down (R15, D-27). */
export const LONG_PRESS_MS = 500;
/** How far it may move before the press counts as scrolling and is cancelled. */
export const MOVE_TOLERANCE_PX = 10;

/**
 * A long press on an element (R15, D-27): `onLongPress` runs once the pointer has stayed down for
 * 500 ms without moving more than 10 px. Pointer events cover touch, mouse and pen alike. Releasing
 * early, moving (the user is scrolling) or `pointercancel` (the browser took over, e.g. to scroll)
 * cancels the press.
 *
 * Returns:
 * - `handlers` to spread on the element: the pointer handlers, plus `onContextMenu`, which stops
 *   Android's long-press context menu;
 * - `swallowClick()`, which returns `true` once for the click that follows a long press (calling it
 *   also clears a leftover one). The browser
 *   still fires that click when the pointer is released, and on a label it would tick the checkbox
 *   (R7). The component decides how to drop it.
 *
 * A custom hook is just a function whose name starts with `use` and that calls other hooks, here
 * `useRef` and `useEffect`. Each component that calls it gets its own refs, like a per-instance
 * service in Angular.
 */
export function useLongPress(onLongPress: (pointerType: string) => void) {
  // Refs, not state: they only matter inside event handlers and must not re-render the component.
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const start = useRef<{ x: number; y: number } | undefined>(undefined);
  // Set when a press fires, until the click that follows it is swallowed. A touch long press may
  // end without any click, so the next press or key press clears it too.
  const fired = useRef(false);

  const cancel = () => {
    clearTimeout(timer.current);
    timer.current = undefined;
    start.current = undefined;
  };

  // A real side effect outside React: don't let a pending timer fire after the component is gone.
  useEffect(() => cancel, []);

  const handlers = {
    onPointerDown: (event: PointerEvent) => {
      // A new press: whatever the last one left behind no longer applies.
      cancel();
      fired.current = false;
      // Only the main button, and only one finger (a second finger is a pinch, not a press).
      if (event.button !== 0 || !event.isPrimary) return;
      start.current = { x: event.clientX, y: event.clientY };
      const { pointerType } = event;
      timer.current = setTimeout(() => {
        cancel();
        fired.current = true;
        onLongPress(pointerType);
      }, LONG_PRESS_MS);
    },
    onPointerMove: (event: PointerEvent) => {
      if (start.current === undefined) return;
      const distance = Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y);
      if (distance > MOVE_TOLERANCE_PX) cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onContextMenu: (event: MouseEvent) => event.preventDefault(),
    onKeyDown: () => {
      fired.current = false;
    },
  };

  const swallowClick = () => {
    const swallow = fired.current;
    fired.current = false;
    return swallow;
  };

  return { handlers, swallowClick };
}
