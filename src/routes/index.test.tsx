import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listsCollection } from '../data/collections';
import { renderRoute } from '../test/renderRoute';
import { seedLists } from '../test/seed';

const listIds = () => listsCollection.toArray.map((list) => list.id).sort();

describe('home route /', () => {
  beforeEach(() => {
    // "Today" is Fri 4 Dec, late in the evening (still before local midnight).
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 23, 30));
  });
  afterEach(() => vi.useRealTimers());

  it('with no lists, shows the empty state and creates nothing', async () => {
    renderRoute('/');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No lists yet' }),
    ).toBeInTheDocument();
    expect(listIds()).toEqual([]);
  });

  it('"New list for today" creates today\'s list and opens it', async () => {
    const user = userEvent.setup();
    const { router } = renderRoute('/');

    await user.click(await screen.findByRole('button', { name: 'New list for today' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Fri 4 Dec' })).toBeInTheDocument();
    expect(screen.getByText('Current list')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-04');
    expect(listIds()).toEqual(['2026-12-04']);
    // The list replaces `/` in the history, so Back doesn't land on `/` and bounce straight back.
    expect(router.history.length).toBe(1);
  });

  it('with lists, opens the newest one, even if it is from an earlier day', async () => {
    await seedLists({ '2026-11-28': ['Bread'], '2026-12-01': ['Milk'] });
    const { router } = renderRoute('/');

    expect(await screen.findByRole('heading', { level: 1, name: 'Tue 1 Dec' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Milk' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-01');
    expect(listIds()).not.toContain('2026-12-04');
  });

  it('replaces / in the history, so back does not return to it', async () => {
    await seedLists({ '2026-12-01': [] });
    const { router } = renderRoute('/');

    await screen.findByRole('heading', { level: 1, name: 'Tue 1 Dec' });

    expect(router.history.length).toBe(1);
  });

  it('moves on from the empty state when a list appears (e.g. created in another tab)', async () => {
    const { router } = renderRoute('/');
    await screen.findByRole('heading', { level: 1, name: 'No lists yet' });

    await seedLists({ '2026-12-04': ['Milk'] });

    expect(await screen.findByRole('heading', { level: 1, name: 'Fri 4 Dec' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-04');
  });
});
