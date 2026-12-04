import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listsCollection } from '../data/collections';
import { renderRoute } from '../test/renderRoute';
import { seedLists } from '../test/seed';

const listIds = () => listsCollection.toArray.map((list) => list.id).sort();

const listLinks = async () =>
  within(await screen.findByRole('navigation', { name: 'Shopping lists' })).getAllByRole('link');

describe('history route /lists', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 9, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('shows every list newest first, with its item counts; the newest is marked current', async () => {
    await seedLists({
      '2026-11-28': [
        { name: 'Bread', checked: true },
        { name: 'Eggs', checked: true },
      ],
      '2026-12-04': ['Milk', { name: 'Tea', checked: true }, 'Jam'],
      '2026-12-01': [],
    });
    renderRoute('/lists');

    expect(await screen.findByRole('heading', { level: 1, name: 'All lists' })).toBeInTheDocument();
    const links = await listLinks();
    expect(links.map((link) => link.textContent)).toEqual([
      'Fri 4 DecCurrent3 items · 1 in the basket',
      'Tue 1 DecNo items',
      'Sat 28 Nov2 items · all in the basket',
    ]);
  });

  it('each list opens its own page', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-11-28': ['Bread'], '2026-12-01': ['Milk'] });
    const { router } = renderRoute('/lists');

    await user.click(await screen.findByRole('link', { name: /Sat 28 Nov/ }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sat 28 Nov' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Bread' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-11-28');
  });

  it('"New list" creates today\'s list and opens it', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-01': ['Milk'] });
    const { router } = renderRoute('/lists');

    await user.click(await screen.findByRole('button', { name: 'New list' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Fri 4 Dec' })).toBeInTheDocument();
    expect(screen.getByText('Nothing on this list yet')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-04');
    expect(listIds()).toEqual(['2026-12-01', '2026-12-04']);
  });

  it('"New list" when today\'s list exists creates nothing and opens today\'s list', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-04': ['Milk'], '2026-12-01': [] });
    const before = localStorage.getItem('msm:lists');
    const { router } = renderRoute('/lists');

    await user.click(await screen.findByRole('button', { name: 'New list' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Fri 4 Dec' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Milk' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-04');
    expect(localStorage.getItem('msm:lists')).toBe(before);
  });

  it('the back link goes to the current list', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-11-28': [], '2026-12-01': [] });
    const { router } = renderRoute('/lists');

    await user.click(await screen.findByRole('link', { name: 'Back to current list' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Tue 1 Dec' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-01');
  });

  it('with no lists, says so', async () => {
    renderRoute('/lists');

    // Scoped to the page: the sidebar (hidden on a phone) says it too.
    expect(within(await screen.findByRole('main')).getByText('No lists yet.')).toBeInTheDocument();
  });

  describe('Appearance switch (N5)', () => {
    const appearance = async () =>
      within(await screen.findByRole('region', { name: 'Appearance' }));

    it('is dark by default', async () => {
      await seedLists({ '2026-12-04': [] });
      renderRoute('/lists');

      const switcher = await appearance();
      expect(switcher.getByRole('button', { name: 'Dark' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(switcher.getByRole('button', { name: 'Light' })).toHaveAttribute(
        'aria-pressed',
        'false',
      );
    });

    it('switching to Light applies and stores it; Dark switches back', async () => {
      const user = userEvent.setup();
      await seedLists({ '2026-12-04': [] });
      renderRoute('/lists');
      const switcher = await appearance();

      await user.click(switcher.getByRole('button', { name: 'Light' }));

      expect(switcher.getByRole('button', { name: 'Light' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(switcher.getByRole('button', { name: 'Dark' })).toHaveAttribute(
        'aria-pressed',
        'false',
      );
      expect(document.documentElement).toHaveAttribute('data-theme', 'light');
      expect(localStorage.getItem('msm:theme')).toBe('light');

      await user.click(switcher.getByRole('button', { name: 'Dark' }));

      expect(switcher.getByRole('button', { name: 'Dark' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
      expect(localStorage.getItem('msm:theme')).toBe('dark');
    });

    it('shows a stored light theme as selected', async () => {
      localStorage.setItem('msm:theme', 'light');
      renderRoute('/lists');

      const switcher = await appearance();
      expect(switcher.getByRole('button', { name: 'Light' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });

    it('falls back to dark when the stored value is invalid', async () => {
      localStorage.setItem('msm:theme', 'sepia');
      renderRoute('/lists');

      const switcher = await appearance();
      expect(switcher.getByRole('button', { name: 'Dark' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });

    it('is there with no lists too', async () => {
      renderRoute('/lists');

      expect(
        within(await screen.findByRole('main')).getByText('No lists yet.'),
      ).toBeInTheDocument();
      expect(await appearance()).toBeTruthy();
    });
  });
});
