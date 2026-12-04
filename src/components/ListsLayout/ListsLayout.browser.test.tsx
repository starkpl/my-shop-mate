import { screen } from '@testing-library/react';
import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { renderRoute } from '../../test/renderRoute';
import { seedLists } from '../../test/seed';

/** Sizes, centring and scrolling of the desktop layout need real layout (happy-dom has none). */
describe('desktop layout (real browser, D-22)', () => {
  it.each([960, 1280, 1920])(
    'at %i px: a centred container of at most 1080 px, a 300 px sidebar, no horizontal scroll',
    async (width) => {
      await page.viewport(width, 800);
      await seedLists({ '2026-12-04': ['Milk'], '2026-12-01': ['Bread'] });
      renderRoute('/lists/2026-12-04');

      const sidebar = await screen.findByRole('complementary', { name: 'Lists' });
      const container = Math.min(width, 1080);
      const box = sidebar.getBoundingClientRect();
      expect(box.width).toBe(300);
      expect(box.left).toBe((width - container) / 2);
      // The list sits right of the sidebar, inside the container.
      const title = screen.getByRole('heading', { level: 1 }).getBoundingClientRect();
      expect(title.left).toBeGreaterThan(box.right);
      expect(title.right).toBeLessThanOrEqual((width + container) / 2);
      expect(document.documentElement.scrollWidth).toBe(width);
    },
  );

  it('the sidebar stays within the screen and scrolls its own list when there are many', async () => {
    await page.viewport(1280, 800);
    const lists = Object.fromEntries(
      Array.from({ length: 30 }, (_, index) => [
        `2026-11-${String(index + 1).padStart(2, '0')}`,
        [],
      ]),
    );
    await seedLists(lists);
    renderRoute('/lists/2026-11-30');

    const sidebar = await screen.findByRole('complementary', { name: 'Lists' });
    const nav = screen.getByRole('navigation', { name: 'Shopping lists' });
    // The scrolling box is the nav's parent (Sidebar.module.css `.lists`).
    const scroller = nav.parentElement;
    expect(scroller).not.toBeNull();
    if (!scroller) return;

    expect(sidebar.getBoundingClientRect().height).toBe(800);
    expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
    // The Appearance switch stays visible at the bottom.
    const appearance = screen.getByRole('region', { name: 'Appearance' }).getBoundingClientRect();
    expect(appearance.bottom).toBeLessThanOrEqual(800);
  });

  it('at 375 px: no sidebar, and the "All lists" link is there', async () => {
    await page.viewport(375, 812);
    await seedLists({ '2026-12-04': [] });
    renderRoute('/lists/2026-12-04');

    expect(await screen.findByRole('link', { name: 'All lists' })).toBeVisible();
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(document.documentElement.scrollWidth).toBe(375);
  });
});
