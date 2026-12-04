import { screen } from '@testing-library/react';
import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { renderRoute } from '../../test/renderRoute';
import { seedLists } from '../../test/seed';

/** The sticky "Start shopping" bar needs real layout (happy-dom has none). */
describe('Start shopping bar (real browser)', () => {
  it('never covers a row that gets keyboard focus on a long list (WCAG 2.4.11)', async () => {
    await page.viewport(375, 812);
    const names = Array.from({ length: 20 }, (_, index) => `Item ${index + 1}`);
    await seedLists({ '2026-12-04': names });
    renderRoute('/lists/2026-12-04');

    const bar = (await screen.findByRole('link', { name: 'Start shopping' })).parentElement;
    const deleteButton = screen.getByRole('button', { name: 'Delete Item 12' });
    expect(bar).not.toBeNull();
    if (!bar) return;

    // Scroll so the row is inside the viewport but under the sticky bar: the case where the
    // browser wouldn't scroll at all without scroll-padding. (window.scrollTo is stubbed in setup.)
    const root = document.documentElement;
    root.scrollTop += deleteButton.getBoundingClientRect().bottom - 812 + 20;
    expect(deleteButton.getBoundingClientRect().bottom).toBeGreaterThan(
      bar.getBoundingClientRect().top,
    );

    deleteButton.focus();

    await expect
      .poll(() => deleteButton.getBoundingClientRect().bottom)
      .toBeLessThanOrEqual(bar.getBoundingClientRect().top);
  });
});
