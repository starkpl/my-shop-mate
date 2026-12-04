import type { Window as HappyDOMWindow } from 'happy-dom';

/**
 * Sets the window width the unit tests' CSS media queries see (happy-dom, D-29). Call it before
 * rendering: happy-dom works out an element's styles when they're first read. Does nothing in the
 * browser project, whose window is a real one (use `page.viewport()` from `vitest/browser` there).
 */
export function setViewportWidth(width: number): void {
  if ('happyDOM' in window) {
    // The cast is safe: only happy-dom's window has a `happyDOM` property.
    (window as unknown as HappyDOMWindow).happyDOM.setViewport({ width, height: 800 });
  }
}
