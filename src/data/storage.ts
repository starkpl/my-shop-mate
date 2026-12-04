/**
 * Asks the browser to keep this site's storage (our lists) instead of evicting it when space is
 * low or the site hasn't been visited for a while, which iOS Safari does (N2, D-10).
 *
 * Called once on start. The answer doesn't change anything in the app, so it's ignored, and so are
 * errors. Skips the request when storage is already persistent, because Firefox may show the user
 * a permission prompt for every call.
 */
export async function requestPersistentStorage(): Promise<void> {
  // Older browsers and non-secure contexts (plain http other than localhost) have no StorageManager.
  if (!navigator.storage?.persist) return;
  try {
    // A browser without persisted() still gets the request.
    if (await navigator.storage.persisted?.()) return;
    await navigator.storage.persist();
  } catch {
    // Nothing to do: the app works the same, the data is just less protected from eviction.
  }
}
