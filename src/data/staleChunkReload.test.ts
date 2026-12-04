import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installStaleChunkReload } from './staleChunkReload';

/** What Vite dispatches when a lazy chunk fails to load. */
function dispatchPreloadError() {
  const event = new Event('vite:preloadError', { cancelable: true });
  window.dispatchEvent(event);
  return event;
}

describe('installStaleChunkReload', () => {
  let uninstall: () => void;
  const reload = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-04T10:00:00') });
    sessionStorage.clear();
    reload.mockReset();
    uninstall = installStaleChunkReload(reload);
  });

  afterEach(() => {
    uninstall();
    vi.useRealTimers();
  });

  it('reloads the page and stops Vite from throwing when a chunk is missing', () => {
    const event = dispatchPreloadError();

    expect(reload).toHaveBeenCalledOnce();
    expect(event.defaultPrevented).toBe(true);
  });

  it('lets the error through if it happens again right after a reload', () => {
    dispatchPreloadError();
    vi.advanceTimersByTime(3_000);
    const second = dispatchPreloadError();

    expect(reload).toHaveBeenCalledOnce();
    expect(second.defaultPrevented).toBe(false);
  });

  it('reloads again once the retry window has passed', () => {
    dispatchPreloadError();
    vi.advanceTimersByTime(60_000);
    dispatchPreloadError();

    expect(reload).toHaveBeenCalledTimes(2);
  });
});
