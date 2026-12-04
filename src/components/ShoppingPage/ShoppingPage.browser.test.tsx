import { screen } from '@testing-library/react';
import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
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
});
