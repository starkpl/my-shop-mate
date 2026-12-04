import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderRoute } from '../test/renderRoute';

describe('home route', () => {
  it('shows the app name', async () => {
    renderRoute('/');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'MyShopMate' }),
    ).toBeInTheDocument();
  });
});
