import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestPersistentStorage } from './storage';

/** Replaces navigator.storage (happy-dom has none) for one test. */
function stubStorage(storage: Partial<StorageManager> | undefined) {
  vi.stubGlobal('navigator', { ...navigator, storage });
}

describe('requestPersistentStorage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('asks for persistent storage when it is not persistent yet', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    stubStorage({ persisted: vi.fn().mockResolvedValue(false), persist });

    await requestPersistentStorage();

    expect(persist).toHaveBeenCalledOnce();
  });

  it('does not ask again when storage is already persistent', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    stubStorage({ persisted: vi.fn().mockResolvedValue(true), persist });

    await requestPersistentStorage();

    expect(persist).not.toHaveBeenCalled();
  });

  it('does nothing when the browser has no StorageManager', async () => {
    stubStorage(undefined);

    await expect(requestPersistentStorage()).resolves.toBeUndefined();
  });

  it('still asks when the browser has persist() but no persisted()', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    stubStorage({ persist });

    await requestPersistentStorage();

    expect(persist).toHaveBeenCalledOnce();
  });

  it('ignores a refusal or an error', async () => {
    stubStorage({
      persisted: vi.fn().mockResolvedValue(false),
      persist: vi.fn().mockRejectedValue(new Error('blocked')),
    });

    await expect(requestPersistentStorage()).resolves.toBeUndefined();
  });
});
