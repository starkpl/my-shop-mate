import { RouterProvider } from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppRouter } from './router';

describe('createAppRouter', () => {
  // Reset before each test, not after: an afterEach here would run before setup.ts's cleanup()
  // (hooks run in reverse order), so the still-mounted router would react to the hash change.
  beforeEach(() => {
    window.location.hash = '';
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 12, 0));
  });

  // Hash history adds window listeners when it's created; only destroy() removes them.
  let router: ReturnType<typeof createAppRouter> | undefined;
  afterEach(() => {
    router?.history.destroy();
    router = undefined;
    vi.useRealTimers();
  });

  it('uses hash history: /#/ renders the home route', async () => {
    window.location.hash = '#/';
    router = createAppRouter();

    render(<RouterProvider router={router} />);

    expect(await screen.findByRole('heading', { name: 'Fri 4 Dec' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });
});
