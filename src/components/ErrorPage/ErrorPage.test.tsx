import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderRoute } from '../../test/renderRoute';

// Make the list route's existence check fail, as it would if localStorage were blocked.
vi.mock('../../data/lists', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../data/lists')>()),
  listExists: () => Promise.reject(new Error('storage blocked')),
}));

describe('ErrorPage (root errorComponent)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows a friendly message with a Reload button and logs the error', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderRoute('/lists/2026-12-04');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
    expect(consoleError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'storage blocked' }),
    );
  });
});
