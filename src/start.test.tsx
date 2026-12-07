import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { itemsCollection, listsCollection } from './data/collections';
import { prepareListsForStart } from './data/lists';
import { sortItems } from './lib/items';
import { renderRoute } from './test/renderRoute';
import { seedLists } from './test/seed';
import { setViewportWidth } from './test/viewport';

/**
 * Opens the app at `path` as src/main.tsx does: the start-up data work first (R17, D-33), then the
 * router, at the rewritten path if the moved list was the one being opened.
 */
async function startApp(path: string) {
  const rewritten = await prepareListsForStart(path);
  return renderRoute(rewritten ?? path);
}

const itemNames = () =>
  within(screen.getByRole('list', { name: 'Items' }))
    .getAllByRole('checkbox')
    .map((checkbox) => checkbox.closest('label')?.textContent);

const heading = () => screen.findByRole('heading', { level: 1 });

/** App start with an unstarted list from an earlier day (R17, D-32). */
describe('app start', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 30, 18, 0));
  });
  afterEach(() => vi.useRealTimers());

  /** Monday's list (and an older, finished one), then the clock moves on to Saturday. */
  async function seedMondayList(items: Parameters<typeof seedLists>[0][string]) {
    await seedLists({ '2026-11-28': [{ name: 'Bread', checked: true }], '2026-11-30': items });
    vi.setSystemTime(new Date(2026, 11, 5, 9, 0));
  }

  it("opens on today's list, with today's heading and the items in order", async () => {
    await seedMondayList(['Milk', 'Eggs', 'Coffee']);
    const { router } = await startApp('/');

    expect(await heading()).toHaveTextContent('Sat 5 Dec');
    expect(screen.getByText('Current list')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-05');
    expect(itemNames()).toEqual(['Milk', 'Eggs', 'Coffee']);
  });

  it("a link to the old date opens the moved list's page", async () => {
    await seedMondayList(['Milk']);
    const { router } = await startApp('/lists/2026-11-30');

    expect(await heading()).toHaveTextContent('Sat 5 Dec');
    expect(router.state.location.pathname).toBe('/lists/2026-12-05');
    expect(screen.queryByText('List not found')).not.toBeInTheDocument();
  });

  it("a link to the old date's shopping mode opens the moved list's shopping mode", async () => {
    await seedMondayList(['Milk']);
    const { router } = await startApp('/lists/2026-11-30/shop');

    expect(await screen.findByText('Shopping')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-05/shop');
    expect(screen.getByRole('checkbox', { name: 'Milk' })).toBeInTheDocument();
  });

  it('a list with a ticked item keeps its date and still opens as the current list', async () => {
    await seedMondayList(['Milk', { name: 'Eggs', checked: true }]);
    const { router } = await startApp('/');

    expect(await heading()).toHaveTextContent('Mon 30 Nov');
    expect(screen.getByText('Current list')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-11-30');
    expect(listsCollection.toArray.map((list) => list.id).sort()).toEqual([
      '2026-11-28',
      '2026-11-30',
    ]);
  });

  it('the history screen shows one list with the new date, not two', async () => {
    await seedMondayList(['Milk', 'Eggs']);
    await startApp('/lists');

    const nav = within(await screen.findByRole('navigation', { name: 'Shopping lists' }));
    expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Sat 5 DecCurrent2 items · 0 in the basket',
      'Sat 28 Nov1 item · all in the basket',
    ]);
  });

  it('the desktop sidebar shows one list with the new date, not two', async () => {
    setViewportWidth(1280);
    await seedMondayList(['Milk']);
    await startApp('/lists/2026-11-30');

    const sidebar = within(await screen.findByRole('complementary', { name: 'Lists' }));
    expect(sidebar.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Sat 5 DecCurrent1 item · 0 in the basket',
      'Sat 28 Nov1 item · all in the basket',
    ]);
    expect(sidebar.getByRole('link', { name: /Sat 5 Dec/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('keeps every item on the moved list, in the same order', async () => {
    await seedMondayList(['Milk', 'Eggs', 'Coffee']);
    const before = sortItems(itemsCollection.toArray.filter((i) => i.listId === '2026-11-30'));
    await startApp('/');
    await heading();

    const after = sortItems(itemsCollection.toArray.filter((i) => i.listId === '2026-12-05'));
    expect(after.map((item) => item.id)).toEqual(before.map((item) => item.id));
  });
});
