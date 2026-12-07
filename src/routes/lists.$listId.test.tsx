import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { itemsCollection, listsCollection } from '../data/collections';
import { renameItem } from '../data/items';
import { moveCurrentListToToday } from '../data/lists';
import { renderRoute } from '../test/renderRoute';
import { seedLists } from '../test/seed';

// The item names in display order: each row's checkbox label (a row also has buttons).
const itemNames = () =>
  within(screen.getByRole('list', { name: 'Items' }))
    .getAllByRole('checkbox')
    .map((checkbox) => checkbox.closest('label')?.textContent);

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

  it('follows its list when the list moves to today, e.g. from another tab (R17)', async () => {
    await seedLists({ '2026-12-01': ['Milk'] });
    const { router } = renderRoute('/lists/2026-12-01');
    await screen.findByRole('heading', { level: 1, name: 'Tue 1 Dec' });

    await act(async () => {
      await moveCurrentListToToday();
    });

    expect(await screen.findByRole('heading', { level: 1, name: 'Fri 4 Dec' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-04');
    expect(screen.getByRole('checkbox', { name: 'Milk' })).toBeInTheDocument();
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

  it('ticked items keep their place in the normal view, also after shopping mode (R7)', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-04': ['Milk', { name: 'Bread', checked: true }, 'Eggs'] });
    renderRoute('/lists/2026-12-04');

    await user.click(await screen.findByRole('checkbox', { name: 'Milk' }));
    expect(itemNames()).toEqual(['Milk', 'Bread', 'Eggs']);

    // Shopping mode shows them at the bottom; back in the normal view nothing has moved.
    await user.click(screen.getByRole('link', { name: 'Start shopping' }));
    expect(await screen.findByRole('heading', { name: 'In the basket · 2' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Done' }));
    await screen.findByText('Current list');
    expect(itemNames()).toEqual(['Milk', 'Bread', 'Eggs']);
    expect(screen.queryByRole('heading', { name: /In the basket/ })).not.toBeInTheDocument();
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

describe('copy to the current list (R9, R10)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 9, 0));
  });
  afterEach(() => vi.useRealTimers());

  const currentListNames = () =>
    itemsCollection.toArray
      .filter((item) => item.listId === '2026-12-01')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((item) => ({ name: item.name, checked: item.checked }));

  it('Copy adds the item, unchecked, to the top of the current list', async () => {
    const user = userEvent.setup();
    await seedLists({
      '2026-11-28': [{ name: 'Olive oil', checked: true }],
      '2026-12-01': ['Bread'],
    });
    renderRoute('/lists/2026-11-28');

    vi.advanceTimersByTime(1000); // after the seeded items, so the copy sorts above them
    await user.click(await screen.findByRole('button', { name: 'Copy Olive oil to current list' }));

    expect(
      await screen.findByRole('button', { name: 'On list: Olive oil is already on current list' }),
    ).toHaveTextContent('On list');
    expect(currentListNames()).toEqual([
      { name: 'Olive oil', checked: false },
      { name: 'Bread', checked: false },
    ]);

    // The current list's own view shows it at the top.
    await user.click(screen.getByRole('link', { name: 'Current' }));
    expect(await screen.findByRole('checkbox', { name: 'Olive oil' })).not.toBeChecked();
    expect(itemNames()).toEqual(['Olive oil', 'Bread']);
  });

  it('shows "On list" for a name already on the current list, checked or not, and adds nothing', async () => {
    const user = userEvent.setup();
    await seedLists({
      '2026-11-28': ['Milk', 'Bread', 'Eggs'],
      '2026-12-01': [' milk', { name: 'BREAD', checked: true }],
    });
    renderRoute('/lists/2026-11-28');

    const milk = await screen.findByRole('button', {
      name: 'On list: Milk is already on current list',
    });
    const bread = screen.getByRole('button', { name: 'On list: Bread is already on current list' });
    expect(milk).toHaveTextContent('On list');
    expect(milk).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Copy Eggs to current list' })).toHaveTextContent(
      'Copy',
    );

    await user.click(milk);
    await user.click(bread);

    expect(currentListNames()).toEqual([
      { name: ' milk', checked: false },
      { name: 'BREAD', checked: true },
    ]);
  });

  it('switches back to Copy when the item is deleted from the current list', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-11-28': ['Milk'], '2026-12-01': [] });
    const { router } = renderRoute('/lists/2026-11-28');

    await user.click(await screen.findByRole('button', { name: 'Copy Milk to current list' }));
    await screen.findByRole('button', { name: 'On list: Milk is already on current list' });

    // Delete it on the current list, then come back.
    await user.click(screen.getByRole('link', { name: 'Current' }));
    await user.click(await screen.findByRole('button', { name: 'Delete Milk' }));
    expect(screen.queryByRole('checkbox', { name: 'Milk' })).not.toBeInTheDocument();
    router.history.back();

    expect(
      await screen.findByRole('button', { name: 'Copy Milk to current list' }),
    ).toHaveTextContent('Copy');
    expect(currentListNames()).toEqual([]);
  });

  it('switches back live, while the previous list stays on screen', async () => {
    await seedLists({ '2026-11-28': ['Milk'], '2026-12-01': ['milk'] });
    renderRoute('/lists/2026-11-28');
    await screen.findByRole('button', { name: 'On list: Milk is already on current list' });

    // Deleted from the current list while this page stays mounted.
    const [onCurrent] = itemsCollection.toArray.filter((item) => item.listId === '2026-12-01');
    await itemsCollection.delete(onCurrent?.id ?? '').when('settled');

    expect(
      await screen.findByRole('button', { name: 'Copy Milk to current list' }),
    ).toBeInTheDocument();
  });

  it('renaming updates Copy / "On list" live, on a previous list and from the current list (R15)', async () => {
    await seedLists({ '2026-11-28': ['Eggs', 'Butter'], '2026-12-01': ['Milk', 'Bread'] });
    renderRoute('/lists/2026-11-28');
    const user = userEvent.setup();
    const eggs = await screen.findByRole('checkbox', { name: 'Eggs' });

    // Edit on the previous list (R5): F2, as a long press needs fake timers (see ListView.test.tsx).
    eggs.focus();
    await user.keyboard('{F2}');
    await user.clear(screen.getByRole('textbox', { name: 'Edit Eggs' }));
    await user.keyboard('milk{Enter}');
    expect(
      await screen.findByRole('button', { name: 'On list: milk is already on current list' }),
    ).toBeInTheDocument();

    // A rename on the current list switches the matching item the other way, and back again.
    const idOn = (listId: string, name: string) =>
      itemsCollection.toArray.find((item) => item.listId === listId && item.name === name)?.id ??
      '';
    renameItem(idOn('2026-12-01', 'Milk'), 'Oat milk');
    expect(
      await screen.findByRole('button', { name: 'Copy milk to current list' }),
    ).toBeInTheDocument();
    renameItem(idOn('2026-12-01', 'Bread'), 'butter');
    expect(
      await screen.findByRole('button', { name: 'On list: Butter is already on current list' }),
    ).toBeInTheDocument();
  });

  it('never flashes Copy for an item already on the current list, even on a cold start', async () => {
    await seedLists({ '2026-11-28': ['Milk'], '2026-12-01': ['milk'] });
    // As on app start: the collections haven't synced from storage yet.
    await Promise.all([itemsCollection.cleanup(), listsCollection.cleanup()]);

    // Record every state the button is in, from the first render on.
    const labels = new Set<string>();
    const observer = new MutationObserver(() => {
      for (const button of screen.queryAllByRole('button', { name: /Milk.*current list/ })) {
        labels.add(button.getAttribute('aria-label') ?? '');
      }
    });
    observer.observe(document.body, { subtree: true, childList: true, attributes: true });
    renderRoute('/lists/2026-11-28');
    await screen.findByRole('button', { name: /Milk is already on current list/ });
    observer.disconnect();

    expect([...labels]).toEqual(['On list: Milk is already on current list']);
  });

  it('the current list shows no copy buttons', async () => {
    await seedLists({ '2026-11-28': ['Milk'], '2026-12-01': ['Bread', 'Eggs'] });
    renderRoute('/lists/2026-12-01');

    expect(await screen.findByRole('checkbox', { name: 'Bread' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /current list/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Copy')).not.toBeInTheDocument();
  });

  it('a list that stops being current gets copy buttons, aimed at the new current list', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-01': ['Milk'] });
    renderRoute('/lists/2026-12-01');
    expect(await screen.findByRole('checkbox', { name: 'Milk' })).toBeInTheDocument();
    expect(screen.queryByText('Copy')).not.toBeInTheDocument();

    await seedLists({ '2026-12-04': [] });

    await user.click(await screen.findByRole('button', { name: 'Copy Milk to current list' }));
    await screen.findByRole('button', { name: 'On list: Milk is already on current list' });
    const copied = itemsCollection.toArray.filter((item) => item.listId === '2026-12-04');
    expect(copied.map((item) => item.name)).toEqual(['Milk']);
  });
});
