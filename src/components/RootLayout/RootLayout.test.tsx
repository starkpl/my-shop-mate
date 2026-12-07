import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listsCollection } from '../../data/collections';
import { renderRoute } from '../../test/renderRoute';
import { seedLists } from '../../test/seed';

/** The page goes to the background or comes back, as when switching apps on a phone. */
function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

const listIds = () => listsCollection.toArray.map((list) => list.id).sort();

/** Back to the front (R17, D-32): an unstarted list moves to today while the app stays open. */
describe('RootLayout: when the app comes back to the front', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 30, 18, 0));
  });
  afterEach(() => {
    vi.useRealTimers();
    // Back to happy-dom's own value.
    Reflect.deleteProperty(document, 'visibilityState');
  });

  it('moves an unstarted list to today and follows it to the new URL, replacing the old one', async () => {
    await seedLists({ '2026-11-30': ['Milk'] });
    const { router } = renderRoute('/lists/2026-11-30');
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Mon 30 Nov');
    const historyLength = router.history.length;

    setVisibility('hidden');
    vi.setSystemTime(new Date(2026, 11, 5, 9, 0));
    setVisibility('visible');

    expect(await screen.findByRole('heading', { level: 1, name: 'Sat 5 Dec' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/2026-12-05');
    expect(router.history.length).toBe(historyLength);
    expect(screen.getByRole('checkbox', { name: 'Milk' })).toBeInTheDocument();
    expect(listIds()).toEqual(['2026-12-05']);
  });

  it('follows the list in shopping mode', async () => {
    await seedLists({ '2026-11-30': ['Milk'] });
    const { router } = renderRoute('/lists/2026-11-30/shop');
    await screen.findByText('Shopping');

    vi.setSystemTime(new Date(2026, 11, 5, 9, 0));
    setVisibility('visible');

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/lists/2026-12-05/shop'));
    expect(await screen.findByText('Shopping')).toBeInTheDocument();
    expect(screen.queryByText('List not found')).not.toBeInTheDocument();
  });

  it('does nothing when the list has a ticked item', async () => {
    await seedLists({ '2026-11-30': ['Milk', { name: 'Eggs', checked: true }] });
    const { router } = renderRoute('/lists/2026-11-30');
    await screen.findByRole('heading', { level: 1, name: 'Mon 30 Nov' });

    vi.setSystemTime(new Date(2026, 11, 5, 9, 0));
    setVisibility('visible');
    // Let the (finished) check run.
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

    expect(router.state.location.pathname).toBe('/lists/2026-11-30');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Mon 30 Nov');
    expect(listIds()).toEqual(['2026-11-30']);
  });

  it('does nothing when the page is hidden', async () => {
    await seedLists({ '2026-11-30': ['Milk'] });
    renderRoute('/lists/2026-11-30');
    await screen.findByRole('heading', { level: 1, name: 'Mon 30 Nov' });

    vi.setSystemTime(new Date(2026, 11, 5, 9, 0));
    setVisibility('hidden');
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

    expect(listIds()).toEqual(['2026-11-30']);
  });

  it('on another page, moves the list but stays where it is', async () => {
    await seedLists({ '2026-11-28': ['Bread'], '2026-11-30': ['Milk'] });
    const { router } = renderRoute('/lists/2026-11-28');
    await screen.findByRole('heading', { level: 1, name: 'Sat 28 Nov' });

    vi.setSystemTime(new Date(2026, 11, 5, 9, 0));
    setVisibility('visible');

    await vi.waitFor(() => expect(listIds()).toEqual(['2026-11-28', '2026-12-05']));
    expect(router.state.location.pathname).toBe('/lists/2026-11-28');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sat 28 Nov');
  });
});
