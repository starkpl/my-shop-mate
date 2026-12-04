import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { renderRoute } from '../../test/renderRoute';
import { seedLists } from '../../test/seed';

/** Touch targets need real layout (happy-dom has none): the copy buttons must be at least 44 px (N4). */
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

describe('ItemRow editing (real browser)', () => {
  it('the edit input fills the row at 375 px, and the row keeps its height and checkbox place (R15)', async () => {
    await page.viewport(375, 812);
    await seedLists({ '2026-11-28': ['Milk'], '2026-12-01': ['Bread'] });
    renderRoute('/lists/2026-11-28');
    const user = userEvent.setup();

    const checkbox = await screen.findByRole('checkbox', { name: 'Milk' });
    const row = checkbox.closest('li') as HTMLElement;
    const rowBefore = row.getBoundingClientRect();
    const checkboxBefore = checkbox.getBoundingClientRect();

    checkbox.focus();
    await user.keyboard('{F2}');
    const input = screen.getByRole('textbox', { name: 'Edit Milk' });

    const rowAfter = row.getBoundingClientRect();
    // 56 px plus the 1 px divider each row draws above itself.
    expect(rowAfter.height).toBe(57);
    expect(rowAfter.height).toBe(rowBefore.height);
    expect(checkbox.getBoundingClientRect()).toEqual(checkboxBefore);
    // Copy, the handle and delete are gone: the input runs from the checkbox to near the row's end.
    const box = input.getBoundingClientRect();
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.left - checkboxBefore.right).toBeLessThanOrEqual(10);
    expect(rowAfter.right - box.right).toBeLessThanOrEqual(16);
    expect(box.width).toBeGreaterThan(250);
    // The same font size as the name.
    expect(getComputedStyle(input).fontSize).toBe('17px');
    // No text selection on the label (a long press would select the name on a phone).
    expect(getComputedStyle(checkbox.closest('label') as HTMLElement).userSelect).toBe('none');
  });
});
