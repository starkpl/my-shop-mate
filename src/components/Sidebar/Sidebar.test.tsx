import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listsCollection } from '../../data/collections';
import { renderRoute } from '../../test/renderRoute';
import { seedLists } from '../../test/seed';
import { setViewportWidth } from '../../test/viewport';

const listIds = () => listsCollection.toArray.map((list) => list.id).sort();

const sidebar = async () => within(await screen.findByRole('complementary', { name: 'Lists' }));

/** The sidebar's list links, as their text (date, "Current" badge, counts). */
const sidebarEntries = async () =>
  (await sidebar()).getAllByRole('link').map((link) => link.textContent);

const pageTitle = () => screen.findByRole('heading', { level: 1 });

/** The desktop sidebar (R13, D-22), through the real router on a wide window. */
describe('desktop sidebar', () => {
  beforeEach(() => {
    // Wide screen: the media query in the CSS shows the sidebar. Set before rendering.
    setViewportWidth(1280);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 9, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('lists every list newest first with counts, beside the open list, which is marked', async () => {
    await seedLists({
      '2026-11-28': [{ name: 'Bread', checked: true }],
      '2026-12-04': ['Milk', { name: 'Tea', checked: true }],
      '2026-12-01': [],
    });
    renderRoute('/lists/2026-12-01');

    expect(await pageTitle()).toHaveTextContent('Tue 1 Dec');
    expect(await sidebarEntries()).toEqual([
      'Fri 4 DecCurrent2 items · 1 in the basket',
      'Tue 1 DecNo items',
      'Sat 28 Nov1 item · all in the basket',
    ]);
    const nav = await sidebar();
    expect(nav.getByRole('link', { name: /Tue 1 Dec/ })).toHaveAttribute('aria-current', 'page');
    expect(nav.getByRole('link', { name: /Fri 4 Dec/ })).not.toHaveAttribute('aria-current');
  });

  it('replaces the "All lists" link in the list header', async () => {
    await seedLists({ '2026-12-04': [] });
    renderRoute('/lists/2026-12-04');

    await sidebar();
    expect(screen.queryByRole('link', { name: 'All lists' })).not.toBeInTheDocument();
  });

  it('switches lists in one click, keeps the layout, and Back returns', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-11-28': ['Bread'], '2026-12-04': ['Milk'] });
    const { router } = renderRoute('/lists/2026-12-04');

    await user.click((await sidebar()).getByRole('link', { name: /Sat 28 Nov/ }));

    expect(await screen.findByRole('checkbox', { name: 'Bread' })).toBeInTheDocument();
    expect(await pageTitle()).toHaveTextContent('Sat 28 Nov');
    expect(router.state.location.pathname).toBe('/lists/2026-11-28');
    expect((await sidebar()).getByRole('link', { name: /Sat 28 Nov/ })).toHaveAttribute(
      'aria-current',
      'page',
    );

    router.history.back();

    expect(await screen.findByRole('checkbox', { name: 'Milk' })).toBeInTheDocument();
    expect((await sidebar()).getByRole('link', { name: /Fri 4 Dec/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('"New list" creates today\'s list, which appears in the sidebar, selected and current', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-01': ['Milk'] });
    const { router } = renderRoute('/lists/2026-12-01');

    await user.click((await sidebar()).getByRole('button', { name: 'New list' }));

    expect(await screen.findByText('Nothing on this list yet')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-04');
    expect(listIds()).toEqual(['2026-12-01', '2026-12-04']);
    expect(await sidebarEntries()).toEqual([
      'Fri 4 DecCurrentNo items',
      'Tue 1 Dec1 item · 0 in the basket',
    ]);
    expect((await sidebar()).getByRole('link', { name: /Fri 4 Dec/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('"New list" when today\'s list exists creates nothing and opens it', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-04': ['Milk'], '2026-12-01': [] });
    const before = localStorage.getItem('msm:lists');
    const { router } = renderRoute('/lists/2026-12-01');

    await user.click((await sidebar()).getByRole('button', { name: 'New list' }));

    expect(await screen.findByRole('checkbox', { name: 'Milk' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-04');
    expect(localStorage.getItem('msm:lists')).toBe(before);
  });

  it('keeps the counts live while items are added, ticked, deleted and copied', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-04': ['Milk'], '2026-12-01': ['Eggs'] });
    renderRoute('/lists/2026-12-04');
    const countOf = async (date: RegExp) =>
      (await sidebar()).getByRole('link', { name: date }).textContent;

    await user.type(await screen.findByLabelText('Item name'), 'Bread{Enter}');
    expect(await countOf(/Fri 4 Dec/)).toBe('Fri 4 DecCurrent2 items · 0 in the basket');

    await user.click(screen.getByRole('checkbox', { name: 'Bread' }));
    expect(await countOf(/Fri 4 Dec/)).toBe('Fri 4 DecCurrent2 items · 1 in the basket');

    await user.click(screen.getByRole('button', { name: 'Delete Milk' }));
    expect(await countOf(/Fri 4 Dec/)).toBe('Fri 4 DecCurrent1 item · all in the basket');

    await user.click((await sidebar()).getByRole('link', { name: /Tue 1 Dec/ }));
    await user.click(await screen.findByRole('button', { name: 'Copy Eggs to current list' }));
    expect(await countOf(/Fri 4 Dec/)).toBe('Fri 4 DecCurrent2 items · 1 in the basket');
  });

  it('holds the Appearance switch, which changes the theme', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-04': [] });
    renderRoute('/lists/2026-12-04');
    const appearance = within((await sidebar()).getByRole('region', { name: 'Appearance' }));

    await user.click(appearance.getByRole('button', { name: 'Light' }));

    expect(appearance.getByRole('button', { name: 'Light' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    expect(localStorage.getItem('msm:theme')).toBe('light');
  });

  it('on All lists, the pane asks to pick a list instead of repeating the lists', async () => {
    await seedLists({ '2026-12-04': [], '2026-12-01': [] });
    renderRoute('/lists');

    expect(await pageTitle()).toHaveTextContent('Pick a list');
    expect(await sidebarEntries()).toHaveLength(2);
    // One list of lists and one Appearance switch on screen: the sidebar's.
    expect(screen.getAllByRole('navigation', { name: 'Shopping lists' })).toHaveLength(1);
    expect(screen.getAllByRole('region', { name: 'Appearance' })).toHaveLength(1);
  });

  describe('is not shown', () => {
    it('in shopping mode', async () => {
      await seedLists({ '2026-12-04': ['Milk'] });
      renderRoute('/lists/2026-12-04/shop');

      expect(await screen.findByRole('link', { name: 'Done' })).toBeInTheDocument();
      expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    });

    it('for an unknown list', async () => {
      await seedLists({ '2026-12-04': [] });
      renderRoute('/lists/2026-01-01');

      expect(await pageTitle()).toHaveTextContent('List not found');
      expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    });

    it('on the empty state', async () => {
      renderRoute('/');

      expect(await pageTitle()).toHaveTextContent('No lists yet');
      expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    });

    it('on a phone', async () => {
      setViewportWidth(375);
      await seedLists({ '2026-12-04': [] });
      renderRoute('/lists/2026-12-04');

      expect(await screen.findByRole('link', { name: 'All lists' })).toBeInTheDocument();
      expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    });
  });
});
