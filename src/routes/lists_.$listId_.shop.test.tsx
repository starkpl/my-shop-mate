import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { itemsCollection, listsCollection } from '../data/collections';
import { moveItem, renameItem } from '../data/items';
import { moveCurrentListToToday } from '../data/lists';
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

  it('has no add, delete or copy controls, and tapping a row toggles it', async () => {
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
    // A freshly ticked item stays in place at first (it moves after a delay, tested below).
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
    listsCollection.insert({
      id: '2026-12-04',
      uid: 'uid-2026-12-04',
      createdAt: new Date().toISOString(),
    });

    expect(await screen.findByText('Previous list')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-03');
  });

  it('follows its list when the list moves to today, e.g. from another tab (R17)', async () => {
    await seedLists({ '2026-12-03': ['Milk'] });
    const { router } = renderRoute('/lists/2026-12-03/shop');
    await screen.findByText('Shopping');

    await act(async () => {
      await moveCurrentListToToday();
    });

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/lists/2026-12-04/shop'));
    expect(await screen.findByRole('checkbox', { name: 'Milk' })).toBeInTheDocument();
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

describe('shopping mode order: ticked items move to the bottom (R11, D-24)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 9, 0));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /**
   * Opens shopping mode, waits for the items, and only then fakes setTimeout too, so the test
   * controls the move delay. (Loading the page itself needs real timeouts.)
   *
   * Testing Library waits for a `setTimeout(0)` after each user-event action and advances fake
   * timers through it only if it sees Jest's. The `jest` stub tells it how, so actions don't hang.
   */
  const openShop = async () => {
    renderRoute('/lists/2026-12-04/shop');
    await screen.findByRole('list', { name: 'Items' });
    vi.stubGlobal('jest', { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) });
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: Date.now() });
    return userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
  };

  // The items list in display order: each item's name, or the label's text.
  const rows = () =>
    within(screen.getByRole('list', { name: 'Items' }))
      .getAllByRole('listitem')
      .map((row) => row.textContent);

  /** Lets time pass (by default the whole move delay), plus any React work it starts. */
  const waitOut = async (ms = 1000) => {
    await act(async () => {
      vi.advanceTimersByTime(ms);
    });
  };

  it('a ticked item stays in place, struck through, then moves to the bottom after 1000 ms', async () => {
    await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs'] });
    const user = await openShop();

    await user.click(screen.getByRole('checkbox', { name: 'Milk' }));
    expect(screen.getByRole('checkbox', { name: 'Milk' })).toBeChecked();
    expect(rows()).toEqual(['Milk', 'Bread', 'Eggs']);

    await waitOut(999);
    expect(rows()).toEqual(['Milk', 'Bread', 'Eggs']);

    await waitOut(1);
    expect(rows()).toEqual(['Bread', 'Eggs', 'In the basket · 1', 'Milk']);
    expect(itemsCollection.toArray.find((item) => item.name === 'Milk')?.checked).toBe(true);
  });

  it('a second tick before the timer fires restarts it, and both move together', async () => {
    await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs', 'Butter'] });
    const user = await openShop();

    await user.click(screen.getByRole('checkbox', { name: 'Eggs' }));
    await waitOut(600);
    await user.click(screen.getByRole('checkbox', { name: 'Milk' }));
    // 1000 ms after the first tick, but only 400 ms after the second: nothing has moved.
    await waitOut(400);
    expect(rows()).toEqual(['Milk', 'Bread', 'Eggs', 'Butter']);

    await waitOut(600);
    // Both in the basket, in the list's own order (not the order they were ticked).
    expect(rows()).toEqual(['Bread', 'Butter', 'In the basket · 2', 'Milk', 'Eggs']);
  });

  it('unticking a pending item within the delay leaves it where it is', async () => {
    await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs'] });
    const user = await openShop();

    await user.click(screen.getByRole('checkbox', { name: 'Bread' }));
    await waitOut(500);
    await user.click(screen.getByRole('checkbox', { name: 'Bread' }));
    await waitOut(2000);

    expect(screen.getByRole('checkbox', { name: 'Bread' })).not.toBeChecked();
    expect(rows()).toEqual(['Milk', 'Bread', 'Eggs']);
  });

  it('unticking a pending item does not restart the timer for the others', async () => {
    await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs'] });
    const user = await openShop();

    await user.click(screen.getByRole('checkbox', { name: 'Milk' }));
    await user.click(screen.getByRole('checkbox', { name: 'Bread' }));
    await waitOut(900);
    await user.click(screen.getByRole('checkbox', { name: 'Bread' }));
    // 1 s after the last tick, Milk moves; Bread (unticked) stays.
    await waitOut(100);
    expect(rows()).toEqual(['Bread', 'Eggs', 'In the basket · 1', 'Milk']);
  });

  it('unticking an item in the bottom group moves it back to its original place at once', async () => {
    await seedLists({
      '2026-12-04': [
        'Milk',
        { name: 'Bread', checked: true },
        'Eggs',
        { name: 'Butter', checked: true },
      ],
    });
    const user = await openShop();
    expect(rows()).toEqual(['Milk', 'Eggs', 'In the basket · 2', 'Bread', 'Butter']);

    await user.click(screen.getByRole('checkbox', { name: 'Bread' }));

    // No waiting for the timer: it's back between Milk and Eggs straight away.
    await waitFor(() =>
      expect(rows()).toEqual(['Milk', 'Bread', 'Eggs', 'In the basket · 1', 'Butter']),
    );
    expect(screen.getByRole('checkbox', { name: 'Bread' })).not.toBeChecked();
  });

  it('opening shopping mode shows ticked items at the bottom straight away', async () => {
    await seedLists({ '2026-12-04': [{ name: 'Milk', checked: true }, 'Bread', 'Eggs'] });
    renderRoute('/lists/2026-12-04/shop');

    await screen.findByRole('checkbox', { name: 'Milk' });
    expect(rows()).toEqual(['Bread', 'Eggs', 'In the basket · 1', 'Milk']);
  });

  it('both groups follow the custom order from the normal view, with no handles (R14)', async () => {
    await seedLists({
      '2026-12-04': [
        'Milk',
        { name: 'Bread', checked: true },
        'Eggs',
        { name: 'Tea', checked: true },
      ],
    });
    const idOf = (name: string) =>
      itemsCollection.toArray.find((item) => item.name === name)?.id ?? '';
    // As if dragged in the normal view: Eggs to the top, Bread to the bottom.
    moveItem('2026-12-04', idOf('Eggs'), 0);
    moveItem('2026-12-04', idOf('Bread'), 3);
    renderRoute('/lists/2026-12-04/shop');

    await screen.findByRole('checkbox', { name: 'Milk' });
    expect(rows()).toEqual(['Eggs', 'Milk', 'In the basket · 2', 'Tea', 'Bread']);
    expect(screen.queryByRole('button', { name: /^Reorder/ })).not.toBeInTheDocument();
  });

  it('after a reload, an item ticked just before it is at the bottom straight away', async () => {
    await seedLists({ '2026-12-04': ['Milk', 'Bread'] });
    const user = await openShop();
    await user.click(screen.getByRole('checkbox', { name: 'Milk' }));

    // A reload within the delay: the pending state is gone, the tick is saved. (Loading needs
    // real timeouts again.)
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() });
    vi.unstubAllGlobals();
    cleanup();
    await Promise.all([itemsCollection.cleanup(), listsCollection.cleanup()]);
    renderRoute('/lists/2026-12-04/shop');

    expect(await screen.findByRole('checkbox', { name: 'Milk' })).toBeChecked();
    expect(rows()).toEqual(['Bread', 'In the basket · 1', 'Milk']);
  });

  it('the "In the basket · N" label shows only when the bottom group has items', async () => {
    await seedLists({ '2026-12-04': ['Milk', 'Bread'] });
    const user = await openShop();
    expect(screen.queryByRole('heading', { name: /In the basket/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Milk' }));
    await waitOut();
    expect(screen.getByRole('heading', { level: 2, name: 'In the basket · 1' })).toBeVisible();

    // Everything ticked: progress and banner count it at once, pending or not. After the move
    // the label comes first, with no empty group above it.
    await user.click(screen.getByRole('checkbox', { name: 'Bread' }));
    expect(screen.getByText('2 of 2 in the basket')).toBeInTheDocument();
    expect(screen.getByText('Everything’s in the basket')).toBeInTheDocument();
    await waitOut();
    expect(rows()).toEqual(['In the basket · 2', 'Milk', 'Bread']);

    // Both back out of the basket: the label goes with the last one.
    await user.click(screen.getByRole('checkbox', { name: 'Milk' }));
    await user.click(screen.getByRole('checkbox', { name: 'Bread' }));
    await waitFor(() => expect(rows()).toEqual(['Milk', 'Bread']));
    expect(screen.queryByRole('heading', { name: /In the basket/ })).not.toBeInTheDocument();
  });

  it("keeps keyboard focus on the moved item's checkbox", async () => {
    await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs'] });
    const user = await openShop();
    const milk = screen.getByRole('checkbox', { name: 'Milk' });

    milk.focus();
    await user.keyboard(' ');
    await waitOut();

    expect(rows()).toEqual(['Bread', 'Eggs', 'In the basket · 1', 'Milk']);
    // The same DOM node, moved rather than re-created, and still focused.
    expect(screen.getByRole('checkbox', { name: 'Milk' })).toBe(milk);
    expect(milk).toHaveFocus();

    // And when it moves back.
    await user.keyboard(' ');
    await waitFor(() => expect(rows()).toEqual(['Milk', 'Bread', 'Eggs']));
    expect(milk).toHaveFocus();
  });

  it('leaving shopping mode during the delay clears the timer, with no errors', async () => {
    const error = vi.spyOn(console, 'error');
    const warn = vi.spyOn(console, 'warn');
    await seedLists({ '2026-12-04': ['Milk', 'Bread'] });
    const user = await openShop();
    const set = vi.spyOn(globalThis, 'setTimeout');
    const clear = vi.spyOn(globalThis, 'clearTimeout');

    await user.click(screen.getByRole('checkbox', { name: 'Milk' }));
    // The move timer: the setTimeout call with the 1000 ms delay.
    const index = set.mock.calls.findIndex(([, delay]) => delay === 1000);
    const timer = set.mock.results[index]?.value;
    expect(timer).toBeDefined();
    expect(clear).not.toHaveBeenCalledWith(timer);

    await user.click(screen.getByRole('link', { name: 'Done' }));
    expect(await screen.findByText('Current list')).toBeInTheDocument();
    expect(clear).toHaveBeenCalledWith(timer);

    await waitOut(2000);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
  it('has no editing (R15): a long press just ticks, as a tap does, and a renamed item shows its new name', async () => {
    await seedLists({ '2026-12-04': ['Milk', 'Bread'] });
    renameItem(
      itemsCollection.toArray.find((item) => item.name === 'Bread')?.id ?? '',
      'Rye bread',
    );
    const user = await openShop();
    expect(rows()).toEqual(['Milk', 'Rye bread']);

    const milk = screen.getByText('Milk');
    await user.pointer({ keys: '[MouseLeft>]', target: milk });
    await waitOut(600);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    await user.pointer({ keys: '[/MouseLeft]', target: milk });

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Milk' })).toBeChecked();
  });
});
