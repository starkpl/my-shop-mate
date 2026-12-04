import { RouterProvider } from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAppRouter } from './router';

describe('createAppRouter', () => {
  // Reset before each test, not after: an afterEach here would run before setup.ts's cleanup()
  // (hooks run in reverse order), so the still-mounted router would react to the hash change.
  beforeEach(() => {
    window.location.hash = '';
  });

  // Hash history adds window listeners when it's created; only destroy() removes them.
  let router: ReturnType<typeof createAppRouter> | undefined;
  afterEach(() => {
    router?.history.destroy();
    router = undefined;
  });

  it('uses hash history: /#/ renders the home route', async () => {
    window.location.hash = '#/';
    router = createAppRouter();

    render(<RouterProvider router={router} />);

    expect(await screen.findByRole('heading', { name: 'MyShopMate' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });
});
