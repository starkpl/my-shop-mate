import { screen } from '@testing-library/react';
import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { renderRoute } from '../../test/renderRoute';
import { seedLists } from '../../test/seed';

/** Touch targets need real layout (jsdom has none): the copy buttons must be at least 44 px (N4). */
describe('ItemRow copy buttons (real browser)', () => {
  it('Copy and "On list" are visible touch targets on a phone, and a long name does not squeeze them', async () => {
    await page.viewport(375, 812);
    await seedLists({
      '2026-11-28': ['Milk', 'Extra virgin olive oil from the little shop on the corner, 1 l'],
      '2026-12-01': ['milk'],
    });
    renderRoute('/lists/2026-11-28');

    const onList = await screen.findByRole('button', {
      name: 'On list: Milk is already on current list',
    });
    const copy = screen.getByRole('button', { name: /^Copy Extra virgin olive oil/ });

    for (const button of [onList, copy]) {
      const box = button.getBoundingClientRect();
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
      // Fully on screen, without hovering.
      expect(box.right).toBeLessThanOrEqual(375);
      expect(getComputedStyle(button).visibility).toBe('visible');
    }
    expect(copy.getBoundingClientRect().width).toBe(onList.getBoundingClientRect().width);
  });
});
