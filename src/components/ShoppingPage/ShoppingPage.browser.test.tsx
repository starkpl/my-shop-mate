import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { page } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderRoute } from '../../test/renderRoute';
import { seedLists } from '../../test/seed';

/** Row size and the bar's fill need real layout (jsdom has none). */
describe('shopping mode layout (real browser)', () => {
  it('has 68 px rows with 20 px text, and the bar fills by the ticked share', async () => {
    await page.viewport(375, 812);
    await seedLists({
      '2026-12-04': [
        'Milk',
        { name: 'Bread', checked: true },
        'Eggs',
        'Extra virgin olive oil from the little shop on the corner, 1 l',
      ],
    });
    renderRoute('/lists/2026-12-04/shop');

    const milk = await screen.findByRole('checkbox', { name: 'Milk' });
    const row = milk.closest('label');
    expect(row).not.toBeNull();
    if (row) {
      expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(68);
      expect(getComputedStyle(row).fontSize).toBe('20px');
      expect(row.getBoundingClientRect().right).toBeLessThanOrEqual(375);
    }

    const done = screen.getByRole('link', { name: 'Done' });
    expect(done.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);

    const bar = screen.getByRole('progressbar');
    const fill = bar.firstElementChild;
    expect(fill).not.toBeNull();
    if (fill) {
      const ratio = fill.getBoundingClientRect().width / bar.getBoundingClientRect().width;
      expect(ratio).toBeCloseTo(0.25, 2);
    }
  });

  it('on a long list, ticking the last item brings the all-done banner into view', async () => {
    const user = userEvent.setup();
    await page.viewport(375, 812);
    const names = Array.from({ length: 15 }, (_, index) => `Item ${index + 1}`);
    // Every item but the first (top) one is already ticked.
    await seedLists({
      '2026-12-04': names.map((name, index) => (index === 0 ? name : { name, checked: true })),
    });
    renderRoute('/lists/2026-12-04/shop');

    await user.click(await screen.findByRole('checkbox', { name: 'Item 1' }));

    const banner = await screen.findByText('Everything’s in the basket');
    await expect.poll(() => banner.getBoundingClientRect().bottom).toBeLessThanOrEqual(812);
    expect(banner.getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
  });
});

/** The reorder animation needs the browser's View Transitions API (jsdom has none). */
describe('shopping mode reorder animation (real browser, R11, D-24)', () => {
  afterEach(() => vi.restoreAllMocks());

  const rows = () =>
    within(screen.getByRole('list', { name: 'Items' }))
      .getAllByRole('listitem')
      .map((row) => row.textContent);

  /** The running slide animations of the item rows (a view transition's pseudo-elements). */
  const rowSlides = () =>
    document
      .getAnimations()
      .filter((animation) =>
        (animation.effect as KeyframeEffect | null)?.pseudoElement?.startsWith(
          '::view-transition-group(item-',
        ),
      );

  it('animates the delayed move and the move back, and keeps focus on the moved checkbox', async () => {
    const user = userEvent.setup();
    await page.viewport(375, 812);
    await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs'] });
    // Spy before the first render: opening the page must not animate.
    const startViewTransition = vi.spyOn(document, 'startViewTransition');
    renderRoute('/lists/2026-12-04/shop');
    const milk = await screen.findByRole('checkbox', { name: 'Milk' });
    expect(startViewTransition).not.toHaveBeenCalled();

    // Tick with the keyboard: stays in place, then slides down after the delay.
    milk.focus();
    await user.keyboard(' ');
    expect(rows()).toEqual(['Milk', 'Bread', 'Eggs']);
    expect(startViewTransition).not.toHaveBeenCalled();

    await expect.poll(() => startViewTransition.mock.calls.length, { timeout: 2000 }).toBe(1);
    // The rows slide in 250 ms, easing out.
    await expect.poll(() => rowSlides().length).toBeGreaterThan(0);
    const slide = rowSlides()[0]?.effect as KeyframeEffect | undefined;
    expect(slide?.getComputedTiming().duration).toBe(250);
    // A CSS animation-timing-function applies per keyframe, not to the effect as a whole.
    expect(slide?.getKeyframes()[0]?.easing).toBe('ease-out');

    await expect.poll(rows).toEqual(['Bread', 'Eggs', 'In the basket · 1', 'Milk']);
    await expect.poll(() => rowSlides().length).toBe(0);
    expect(screen.getByRole('checkbox', { name: 'Milk' })).toBe(milk);
    expect(milk).toHaveFocus();

    // Untick from the bottom group: moves back at once, with the same animation.
    await user.keyboard(' ');
    await expect.poll(() => startViewTransition.mock.calls.length).toBe(2);
    // The move back really slides (the held render in handleToggle makes it animate).
    await expect.poll(() => rowSlides().length).toBeGreaterThan(0);
    await expect.poll(rows).toEqual(['Milk', 'Bread', 'Eggs']);
    await expect.poll(() => rowSlides().length).toBe(0);
    expect(milk).toHaveFocus();
  });
});
