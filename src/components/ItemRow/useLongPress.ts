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
 * Spread the returned handlers on the element. Besides the pointer handlers they include:
 * - `onClickCapture`, which swallows the click that follows a long press, so a long press on a
 *   label doesn't also tick its checkbox (R7);
 * - `onContextMenu`, which stops Android's long-press context menu.
 *
 * A custom hook is just a function whose name starts with `use` and that calls other hooks, here
 * `useRef` and `useEffect`. Each component that calls it gets its own refs, like a per-instance
 * service in Angular.
 */
export function useLongPress(onLongPress: (pointerType: string) => void) {
  // Refs, not state: they only matter inside event handlers and must not re-render the component.
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const start = useRef<{ x: number; y: number } | undefined>(undefined);
  // Set when a press fires, until the click that follows it (or the next press) clears it.
  const fired = useRef(false);

  const cancel = () => {
    clearTimeout(timer.current);
    timer.current = undefined;
    start.current = undefined;
  };

  // A real side effect outside React: don't let a pending timer fire after the component is gone.
  useEffect(() => cancel, []);

  return {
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
    onClickCapture: (event: MouseEvent) => {
      if (!fired.current) return;
      fired.current = false;
      // Stops the label from passing the click on to its checkbox. A click straight on the
      // checkbox still reaches React's onChange, which checks `defaultPrevented` itself.
      event.preventDefault();
    },
    // A touch long press may end without any click. Typing next must not be swallowed then.
    onKeyDown: () => {
      fired.current = false;
    },
  };
}
