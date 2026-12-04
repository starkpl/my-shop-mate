import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from '@tanstack/react-router';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ListSummary } from '../../data/types';
import { ListLinks } from './ListLinks';

const summaries: ListSummary[] = [
  { id: '2026-12-04', itemCount: 3, checkedCount: 1 },
  { id: '2026-12-01', itemCount: 0, checkedCount: 0 },
  { id: '2026-11-28', itemCount: 2, checkedCount: 2 },
];

/** Renders ListLinks alone in a one-route router at `path`, since its links need a router. */
function renderListLinks(props: Parameters<typeof ListLinks>[0], path = '/lists') {
  const rootRoute = createRootRoute({ component: () => <ListLinks {...props} /> });
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(<RouterProvider router={router} />);
}

// The router renders asynchronously, hence `findBy`.
const links = async () =>
  within(await screen.findByRole('navigation', { name: 'Shopping lists' })).getAllByRole('link');

describe('ListLinks', () => {
  it.each(['cards', 'compact'] as const)(
    '%s: every list in the given order, with its counts; the newest is marked current',
    async (variant) => {
      renderListLinks({ summaries, variant });

      expect((await links()).map((link) => link.textContent)).toEqual([
        'Fri 4 DecCurrent3 items · 1 in the basket',
        'Tue 1 DecNo items',
        'Sat 28 Nov2 items · all in the basket',
      ]);
      expect((await links()).map((link) => link.getAttribute('href'))).toEqual([
        '/lists/2026-12-04',
        '/lists/2026-12-01',
        '/lists/2026-11-28',
      ]);
    },
  );

  it('marks the open list with aria-current="page", and only that one', async () => {
    renderListLinks({ summaries, variant: 'compact' }, '/lists/2026-12-01');

    expect(await screen.findByRole('link', { name: /Tue 1 Dec/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: /Fri 4 Dec/ })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: /Sat 28 Nov/ })).not.toHaveAttribute('aria-current');
  });

  it('marks nothing on a page that is no list', async () => {
    renderListLinks({ summaries, variant: 'cards' }, '/lists');

    for (const link of await links()) expect(link).not.toHaveAttribute('aria-current');
  });

  it('with no lists, says so instead of an empty navigation', async () => {
    renderListLinks({ summaries: [], variant: 'compact' });

    expect(await screen.findByText('No lists yet.')).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});
