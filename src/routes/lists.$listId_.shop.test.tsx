import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { itemsCollection, listsCollection } from '../data/collections';
import { renderRoute } from '../test/renderRoute';
import { seedLists } from '../test/seed';

describe('shopping mode /lists/$listId/shop (R11, R12)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 9, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('"Start shopping" on the current list opens shopping mode', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-11-28': [], '2026-12-04': ['Milk'] });
    const { router } = renderRoute('/lists/2026-12-04');

    await user.click(await screen.findByRole('link', { name: 'Start shopping' }));

    expect(await screen.findByText('Shopping')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Fri 4 Dec' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-04/shop');
  });

  it('a previous list has no "Start shopping"', async () => {
    await seedLists({ '2026-11-28': ['Bread'], '2026-12-04': ['Milk'] });
    renderRoute('/lists/2026-11-28');

    expect(await screen.findByText('Previous list')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Start shopping' })).not.toBeInTheDocument();
  });

  it('has no add, delete or copy controls, and tapping a row toggles it in place', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs'] });
    renderRoute('/lists/2026-12-04/shop');

    const list = await screen.findByRole('list', { name: 'Items' });
    expect(screen.queryByLabelText('Item name')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(list).queryAllByRole('button')).toEqual([]);
    expect(screen.queryByRole('button', { name: /Delete|Copy|Add/ })).not.toBeInTheDocument();

    // Tap the name (the row is a label), not just the checkbox.
    await user.click(within(list).getByText('Bread'));
    expect(screen.getByRole('checkbox', { name: 'Bread' })).toBeChecked();
    // Checked items stay where they were (R7).
    const names = within(list)
      .getAllByRole('checkbox')
      .map((checkbox) => checkbox.closest('label')?.textContent);
    expect(names).toEqual(['Milk', 'Bread', 'Eggs']);

    await user.click(screen.getByRole('checkbox', { name: 'Bread' }));
    expect(screen.getByRole('checkbox', { name: 'Bread' })).not.toBeChecked();
    // The same data as the normal view: the toggle is saved on the item.
    expect(itemsCollection.toArray.find((item) => item.name === 'Bread')?.checked).toBe(false);
  });

  it('progress text and bar follow the ticks, and the banner shows when everything is in', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-04': ['Milk', { name: 'Bread', checked: true }, 'Eggs'] });
    renderRoute('/lists/2026-12-04/shop');

    const bar = await screen.findByRole('progressbar', { name: 'In the basket' });
    expect(screen.getByText('1 of 3 in the basket')).toBeInTheDocument();
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '3');
    expect(bar).toHaveAttribute('aria-valuenow', '1');
    expect(bar).toHaveAttribute('aria-valuetext', '1 of 3 in the basket');
    expect(screen.queryByText('Everything’s in the basket')).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Milk' }));
    expect(screen.getByText('2 of 3 in the basket')).toBeInTheDocument();
    expect(bar).toHaveAttribute('aria-valuenow', '2');

    await user.click(screen.getByRole('checkbox', { name: 'Eggs' }));
    expect(screen.getByText('3 of 3 in the basket')).toBeInTheDocument();
    expect(bar).toHaveAttribute('aria-valuenow', '3');
    // Inside a live region, so screen readers announce it.
    expect(
      within(screen.getByRole('status')).getByText('Everything’s in the basket'),
    ).toBeVisible();

    // Unticking one hides the banner again.
    await user.click(screen.getByRole('checkbox', { name: 'Eggs' }));
    expect(screen.queryByText('Everything’s in the basket')).not.toBeInTheDocument();
  });

  it('"Finish shopping" in the banner goes back to the list', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-04': [{ name: 'Milk', checked: true }] });
    const { router } = renderRoute('/lists/2026-12-04/shop');

    await user.click(await screen.findByRole('link', { name: 'Finish shopping' }));

    expect(await screen.findByText('Current list')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-04');
  });

  it('an empty list shows a short message, no progress bar and no banner', async () => {
    await seedLists({ '2026-12-04': [] });
    renderRoute('/lists/2026-12-04/shop');

    expect(await screen.findByText(/Nothing on this list yet/)).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Items' })).not.toBeInTheDocument();
    expect(screen.queryByText('Everything’s in the basket')).not.toBeInTheDocument();
  });

  it('"Done" returns to the list view', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-04': ['Milk'] });
    const { router } = renderRoute('/lists/2026-12-04/shop');

    await user.click(await screen.findByRole('link', { name: 'Done' }));

    expect(await screen.findByText('Current list')).toBeInTheDocument();
    expect(screen.getByLabelText('Item name')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-04');
  });

  it('the browser back button leaves shopping mode', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-04': ['Milk'] });
    const { router } = renderRoute('/lists/2026-12-04');

    await user.click(await screen.findByRole('link', { name: 'Start shopping' }));
    await screen.findByText('Shopping');
    router.history.back();

    expect(await screen.findByText('Current list')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-04');
  });

  it('a reload stays in shopping mode, with the ticks kept', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-04': ['Milk', 'Bread'] });
    renderRoute('/lists/2026-12-04/shop');
    await user.click(await screen.findByRole('checkbox', { name: 'Milk' }));

    // A reload: the page goes away and the collections sync again from storage.
    cleanup();
    await Promise.all([itemsCollection.cleanup(), listsCollection.cleanup()]);
    const { router } = renderRoute('/lists/2026-12-04/shop');

    expect(await screen.findByRole('checkbox', { name: 'Milk' })).toBeChecked();
    expect(screen.getByText('Shopping')).toBeInTheDocument();
    expect(screen.getByText('1 of 2 in the basket')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-04/shop');
  });

  it('a previous list redirects to its normal view, replacing the /shop entry', async () => {
    await seedLists({ '2026-11-28': ['Bread'], '2026-12-04': ['Milk'] });
    const { router } = renderRoute('/lists/2026-11-28/shop');

    expect(await screen.findByText('Previous list')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Sat 28 Nov' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-11-28');
    expect(router.history.length).toBe(1);
  });

  it('leaves shopping mode when a newer list appears while it is open', async () => {
    await seedLists({ '2026-12-03': ['Milk'] });
    const { router } = renderRoute('/lists/2026-12-03/shop');
    await screen.findByText('Shopping');

    // E.g. "New list" in another tab: this list is no longer the current one.
    listsCollection.insert({ id: '2026-12-04', createdAt: new Date().toISOString() });

    expect(await screen.findByText('Previous list')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-03');
  });

  it('an unknown list id shows not found', async () => {
    await seedLists({ '2026-12-04': [] });
    renderRoute('/lists/2026-12-02/shop');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'List not found' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go home' })).toBeInTheDocument();
  });
});
