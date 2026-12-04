import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { itemsCollection } from '../data/collections';
import { renderRoute } from '../test/renderRoute';
import { seedLists } from '../test/seed';

const itemNames = () =>
  within(screen.getByRole('list', { name: 'Items' }))
    .getAllByRole('listitem')
    .map((row) => row.textContent);

describe('list route /lists/$listId', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 9, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('the current list has "New list" and a link to all lists', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-11-28': [], '2026-12-04': ['Milk'] });
    const { router } = renderRoute('/lists/2026-12-04');

    expect(await screen.findByRole('heading', { level: 1, name: 'Fri 4 Dec' })).toBeInTheDocument();
    expect(screen.getByText('Current list')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New list' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Current/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'All lists' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'All lists' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists');
  });

  it('a previous list is marked as such and links to the current list', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-11-28': ['Bread'], '2026-12-01': ['Milk'] });
    renderRoute('/lists/2026-11-28');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sat 28 Nov' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Previous list')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'New list' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Current' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Tue 1 Dec' })).toBeInTheDocument();
    expect(screen.getByText('Current list')).toBeInTheDocument();
  });

  it('a previous list supports add, tick and delete (R5)', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-11-28': ['Bread'], '2026-12-01': ['Milk'] });
    renderRoute('/lists/2026-11-28');

    vi.advanceTimersByTime(1000); // after the seeded items, so it sorts above them
    await user.type(await screen.findByLabelText('Item name'), 'Butter{Enter}');
    expect(await screen.findByRole('checkbox', { name: 'Butter' })).toBeInTheDocument();
    expect(itemNames()).toEqual(['Butter', 'Bread']);

    await user.click(screen.getByRole('checkbox', { name: 'Bread' }));
    expect(screen.getByRole('checkbox', { name: 'Bread' })).toBeChecked();
    expect(screen.getByText('1 of 2 in the basket')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete Butter' }));
    expect(screen.queryByRole('checkbox', { name: 'Butter' })).not.toBeInTheDocument();

    // The current list is untouched.
    const currentItems = itemsCollection.toArray.filter((item) => item.listId === '2026-12-01');
    expect(currentItems.map((item) => item.name)).toEqual(['Milk']);
  });

  it('text typed on one list does not carry over to another', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-11-28': [], '2026-12-01': [] });
    renderRoute('/lists/2026-11-28');

    await user.type(await screen.findByLabelText('Item name'), 'Half typed');
    await user.click(screen.getByRole('link', { name: 'Current' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Tue 1 Dec' })).toBeInTheDocument();
    expect(screen.getByLabelText('Item name')).toHaveValue('');
  });

  it('an unknown list id shows not found with a link home', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-01': [] });
    const { router } = renderRoute('/lists/2026-12-02');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'List not found' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Go home' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Tue 1 Dec' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-01');
  });

  it('any unknown URL shows not found too', async () => {
    renderRoute('/nowhere');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'List not found' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go home' })).toBeInTheDocument();
  });

  it('browser back and forward move between the screens', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-11-28': ['Bread'], '2026-12-01': ['Milk'] });
    const { router } = renderRoute('/');
    await screen.findByRole('heading', { level: 1, name: 'Tue 1 Dec' });

    await user.click(screen.getByRole('link', { name: 'All lists' }));
    await user.click(await screen.findByRole('link', { name: /Sat 28 Nov/ }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sat 28 Nov' }),
    ).toBeInTheDocument();

    router.history.back();
    expect(await screen.findByRole('heading', { level: 1, name: 'All lists' })).toBeInTheDocument();
    router.history.back();
    expect(await screen.findByRole('heading', { level: 1, name: 'Tue 1 Dec' })).toBeInTheDocument();
    router.history.forward();
    expect(await screen.findByRole('heading', { level: 1, name: 'All lists' })).toBeInTheDocument();
  });
});
