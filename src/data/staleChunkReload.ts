/** sessionStorage key: when the page last reloaded itself because a lazy chunk was missing. */
const LAST_RELOAD_KEY = 'msm:staleChunkReloadAt';
/** A second failure this soon after a reload means the reload didn't help: stop and show the error. */
const RETRY_WINDOW_MS = 10_000;

/**
 * Reloads the page when a lazily loaded route chunk can't be fetched.
 *
 * After a deploy, the new service worker takes control of an open app (`autoUpdate`, D-23) and
 * deletes the old version's precached files. The page still runs the old JS, so the next route it
 * lazy-loads asks for a file that no longer exists, offline or online. Vite reports this as a
 * `vite:preloadError` event. A reload loads the new version, which has every file it needs.
 *
 * Reloads at most once per {@link RETRY_WINDOW_MS}, so a really broken deploy shows the error
 * screen instead of reloading forever. Returns a function that removes the listener (for tests).
 */
export function installStaleChunkReload(reload: () => void = () => window.location.reload()) {
  function onPreloadError(event: Event) {
    const lastReload = Number(sessionStorage.getItem(LAST_RELOAD_KEY) ?? 0);
    if (Date.now() - lastReload < RETRY_WINDOW_MS) return; // Let the error reach the router.
    sessionStorage.setItem(LAST_RELOAD_KEY, String(Date.now()));
    event.preventDefault(); // Tells Vite not to throw: the page is going away anyway.
    reload();
  }
  window.addEventListener('vite:preloadError', onPreloadError);
  return () => window.removeEventListener('vite:preloadError', onPreloadError);
}
