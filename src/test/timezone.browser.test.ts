import { describe, expect, it } from 'vitest';

describe('browser test environment', () => {
  it('runs in the same time zone as the happy-dom tests (Europe/Warsaw, ahead of UTC)', () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe('Europe/Warsaw');
  });
});
