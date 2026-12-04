import { RouterProvider } from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createAppRouter } from './router';

describe('createAppRouter', () => {
  afterEach(() => {
    window.location.hash = '';
  });

  it('uses hash history: /#/ renders the home route', async () => {
    window.location.hash = '#/';
    const router = createAppRouter();

    render(<RouterProvider router={router} />);

    expect(await screen.findByRole('heading', { name: 'MyShopMate' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });
});
