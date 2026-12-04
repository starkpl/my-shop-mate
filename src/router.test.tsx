import { RouterProvider } from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppRouter } from './router';
import { seedLists } from './test/seed';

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

    expect(await screen.findByRole('heading', { name: 'No lists yet' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('a reload on a list URL opens that list again', async () => {
    await seedLists({ '2026-11-28': ['Bread'], '2026-12-01': [] });
    window.location.hash = '#/lists/2026-11-28';
    router = createAppRouter();

    render(<RouterProvider router={router} />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sat 28 Nov' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Bread' })).toBeInTheDocument();
  });

  it('navigating writes the hash, and the back button returns', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-01': [] });
    window.location.hash = '#/lists/2026-12-01';
    router = createAppRouter();
    render(<RouterProvider router={router} />);

    await user.click(await screen.findByRole('link', { name: 'All lists' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'All lists' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/lists');

    router.history.back();
    expect(await screen.findByRole('heading', { level: 1, name: 'Tue 1 Dec' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/lists/2026-12-01');
  });
});
