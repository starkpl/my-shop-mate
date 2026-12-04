import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { page } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderRoute } from '../../test/renderRoute';
import { seedLists } from '../../test/seed';

/** Row size and the bar's fill need real layout (happy-dom has none). */
describe('shopping mode layout (real browser)', () => {
  it('has rows the size of the normal view, and the bar fills by the ticked share', async () => {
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
    const next = screen.getByRole('checkbox', { name: 'Eggs' }).closest('label');
    expect(row).not.toBeNull();
    expect(next).not.toBeNull();
    if (row && next) {
      // The tap target is the whole row (N4), 56 px with 17 px text, as in the normal view (D-26).
      expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(56);
      expect(getComputedStyle(row).fontSize).toBe('17px');
      expect(row.getBoundingClientRect().right).toBeLessThanOrEqual(375);
      // One-line rows sit 56 px apart, the divider included.
      expect(next.getBoundingClientRect().top - row.getBoundingClientRect().top).toBe(56);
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

/** The reorder animation needs the browser's View Transitions API (happy-dom has none). */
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

  /**
   * Records each view transition React starts (and the scroll position when it started, before
   * React's update runs), so a test can wait on its phases.
   */
  const recordTransitions = () => {
    const transitions: { transition: ViewTransition; scrollAtStart: number }[] = [];
    const start = document.startViewTransition.bind(document);
    vi.spyOn(document, 'startViewTransition').mockImplementation((options) => {
      const transition = start(options);
      transitions.push({ transition, scrollAtStart: window.scrollY });
      return transition;
    });
    return transitions;
  };

  it('during the slide, a tap on a row that is not moving reaches its checkbox', async () => {
    const user = userEvent.setup();
    await page.viewport(375, 812);
    await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs'] });
    const transitions = recordTransitions();
    renderRoute('/lists/2026-12-04/shop');

    // Eggs is last, so ticking it moves only Eggs (below the new label); Milk stays put.
    await user.click(await screen.findByRole('checkbox', { name: 'Eggs' }));
    await expect.poll(() => transitions.length, { timeout: 2000 }).toBe(1);
    await transitions[0]?.transition.ready;
    expect(rowSlides().length).toBeGreaterThan(0);

    // Mid-slide, the point over Milk's checkbox must hit that checkbox, not the transition's
    // overlay (which takes every tap by default). Rows that are sliding themselves can't be hit
    // until they land (browser behaviour); that's not tested here.
    const milk = screen.getByRole('checkbox', { name: 'Milk' });
    const box = milk.getBoundingClientRect();
    expect(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)).toBe(milk);
  });

  it('on a long list, the scroll to the banner after the move does not jump at the end', async () => {
    const user = userEvent.setup();
    await page.viewport(375, 812);
    const names = Array.from({ length: 15 }, (_, index) => `Item ${index + 1}`);
    await seedLists({ '2026-12-04': names });
    const transitions = recordTransitions();
    // No scroll anchoring (as in Safari), so the page itself doesn't follow the banner down when
    // the label appears: the page's own scroll effect has to.
    document.documentElement.style.overflowAnchor = 'none';
    document.body.style.overflowAnchor = 'none';
    renderRoute('/lists/2026-12-04/shop');
    await screen.findByRole('checkbox', { name: 'Item 1' });

    // Tick everything quickly: the banner scrolls into view, then the delayed move adds the
    // "In the basket" label above it, which pushes it down.
    for (const name of names) await user.click(screen.getByRole('checkbox', { name }));
    await expect.poll(() => transitions.length, { timeout: 2000 }).toBe(1);
    const { transition, scrollAtStart } = transitions[0] ?? {};
    await transition?.updateCallbackDone;
    // The label pushed the banner down, and the page scrolled to it during React's commit,
    // before the browser captured the new state for the slide.
    const scrollWhenCaptured = window.scrollY;
    expect(scrollWhenCaptured).toBeGreaterThan(scrollAtStart ?? Infinity);
    await transition?.finished;
    // Any scroll happened before the new snapshot, so the slide ends where the page is.
    expect(window.scrollY).toBe(scrollWhenCaptured);
    const banner = screen.getByText('Everything’s in the basket');
    expect(banner.getBoundingClientRect().bottom).toBeLessThanOrEqual(812);
    document.documentElement.style.overflowAnchor = '';
    document.body.style.overflowAnchor = '';
  });
});
