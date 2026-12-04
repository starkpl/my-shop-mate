import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { renderRoute } from '../../test/renderRoute';
import { seedLists } from '../../test/seed';

/**
 * Reordering by drag (R14). dnd-kit measures the rows to work out where an item lands, so these
 * tests need real layout (happy-dom has none, D-21).
 */
describe('reorder items by dragging (real browser)', () => {
  const itemNames = () =>
    within(screen.getByRole('list', { name: 'Items' }))
      .getAllByRole('checkbox')
      .map((checkbox) => checkbox.closest('label')?.textContent);

  const status = () => screen.getByRole('status');

  /** The vertical centre of an item's row. */
  const rowCentre = (name: string) => {
    const row = screen.getByRole('checkbox', { name }).closest('li');
    if (!row) throw new Error(`No row for ${name}`);
    const box = row.getBoundingClientRect();
    return box.top + box.height / 2;
  };

  /**
   * Drags with a pointer (as dnd-kit sees a mouse or a finger): down on `element`, a few moves to
   * `toY`, then up. Synthetic events, so the test controls every step.
   */
  async function pointerDrag(element: Element, toY: number, pointerType: 'mouse' | 'touch') {
    const box = element.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const fromY = box.top + box.height / 2;
    const init = { bubbles: true, isPrimary: true, pointerId: 1, pointerType, button: 0 };
    element.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: x, clientY: fromY }));
    const steps = 8;
    for (let step = 1; step <= steps; step++) {
      const clientY = fromY + ((toY - fromY) * step) / steps;
      document.dispatchEvent(new PointerEvent('pointermove', { ...init, clientX: x, clientY }));
      // Let dnd-kit measure and React re-render between moves.
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    document.dispatchEvent(new PointerEvent('pointerup', { ...init, clientX: x, clientY: toY }));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }

  it('keyboard: Space picks up, ArrowDown moves, Space drops; the order is saved', async () => {
    const user = userEvent.setup();
    await page.viewport(375, 812);
    await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs'] });
    const { unmount } = renderRoute('/lists/2026-12-04');

    (await screen.findByRole('button', { name: 'Reorder Milk' })).focus();
    await user.keyboard(' ');
    await expect.poll(() => status().textContent).toBe('Picked up Milk.');
    await user.keyboard('{ArrowDown}');
    await expect.poll(() => status().textContent).toBe('Milk moved to position 2 of 3.');
    await user.keyboard(' ');

    await expect.poll(itemNames).toEqual(['Bread', 'Milk', 'Eggs']);
    expect(status()).toHaveTextContent('Milk dropped at position 2 of 3.');
    // Focus stays on the handle, so the user can keep moving the same item.
    expect(screen.getByRole('button', { name: 'Reorder Milk' })).toHaveFocus();
    expect(localStorage.getItem('msm:items')).toContain('"sortKey"');

    // As after a reload: a fresh render reads the saved order.
    unmount();
    renderRoute('/lists/2026-12-04');
    expect(await screen.findByRole('checkbox', { name: 'Milk' })).toBeInTheDocument();
    expect(itemNames()).toEqual(['Bread', 'Milk', 'Eggs']);
  });

  it('keyboard: Escape cancels and writes nothing; dropping in the same place writes nothing', async () => {
    const user = userEvent.setup();
    await page.viewport(375, 812);
    await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs'] });
    renderRoute('/lists/2026-12-04');
    const before = localStorage.getItem('msm:items');

    (await screen.findByRole('button', { name: 'Reorder Bread' })).focus();
    await user.keyboard(' ');
    await user.keyboard('{ArrowDown}');
    await expect.poll(() => status().textContent).toBe('Bread moved to position 3 of 3.');
    await user.keyboard('{Escape}');
    await expect
      .poll(() => status().textContent)
      .toBe('Reorder cancelled. Bread is back at position 2 of 3.');

    await user.keyboard(' ');
    await user.keyboard(' ');
    await expect.poll(() => status().textContent).toBe('Bread dropped at position 2 of 3.');

    expect(itemNames()).toEqual(['Milk', 'Bread', 'Eggs']);
    expect(localStorage.getItem('msm:items')).toBe(before);
  });

  it.each(['mouse', 'touch'] as const)(
    'a %s drag from the handle moves the item to where it is dropped',
    async (pointerType) => {
      await page.viewport(375, 812);
      await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs', 'Butter'] });
      renderRoute('/lists/2026-12-04');

      const handle = await screen.findByRole('button', { name: 'Reorder Milk' });
      await pointerDrag(handle, rowCentre('Eggs') + 10, pointerType);

      await expect.poll(itemNames).toEqual(['Bread', 'Eggs', 'Milk', 'Butter']);
      expect(status()).toHaveTextContent('Milk dropped at position 3 of 4.');
    },
  );

  it('a tall row (a long, wrapping name) can be dragged to the very top and bottom', async () => {
    await page.viewport(375, 812);
    const long = 'Extra virgin olive oil from the little shop on the corner by the station, 1 l';
    await seedLists({ '2026-11-28': ['Milk', 'Bread', 'Eggs', long], '2026-12-01': [] });
    renderRoute('/lists/2026-11-28');

    const handle = await screen.findByRole('button', { name: `Reorder ${long}` });
    const tall = screen.getByRole('checkbox', { name: long }).closest('li');
    // Taller than two normal rows: its centre can't reach the first row's centre.
    expect(tall?.getBoundingClientRect().height).toBeGreaterThan(2 * 56);
    const card = screen.getByRole('list', { name: 'Items' }).getBoundingClientRect();

    await pointerDrag(handle, card.top - 40, 'mouse');
    await expect.poll(itemNames).toEqual([long, 'Milk', 'Bread', 'Eggs']);

    await pointerDrag(
      screen.getByRole('button', { name: `Reorder ${long}` }),
      card.bottom + 40,
      'touch',
    );
    await expect.poll(itemNames).toEqual(['Milk', 'Bread', 'Eggs', long]);
  });

  it('a touch drag that starts on the row (not the handle) does not reorder; only the handle blocks scrolling', async () => {
    await page.viewport(375, 812);
    await seedLists({ '2026-12-04': ['Milk', 'Bread', 'Eggs'] });
    renderRoute('/lists/2026-12-04');

    const milkName = await screen.findByText('Milk');
    await pointerDrag(milkName, rowCentre('Eggs') + 10, 'touch');

    expect(itemNames()).toEqual(['Milk', 'Bread', 'Eggs']);
    // The browser scrolls the page for a touch anywhere but the handle.
    const handle = screen.getByRole('button', { name: 'Reorder Milk' });
    expect(getComputedStyle(handle).touchAction).toBe('none');
    for (const element of [milkName, milkName.closest('label'), milkName.closest('li')]) {
      expect(element && getComputedStyle(element).touchAction).toBe('auto');
    }
  });

  it('handles are touch-sized and a previous list with long names fits a phone, with no horizontal scroll', async () => {
    await page.viewport(375, 812);
    await seedLists({
      '2026-11-28': ['Milk', 'Extra virgin olive oil from the little shop on the corner, 1 l'],
      '2026-12-01': ['milk'],
    });
    renderRoute('/lists/2026-11-28');

    const handles = await screen.findAllByRole('button', { name: /^Reorder / });
    expect(handles).toHaveLength(2);
    for (const name of ['Milk', 'Extra virgin olive oil from the little shop on the corner, 1 l']) {
      const row = screen.getByRole('checkbox', { name }).closest('li');
      expect(row).not.toBeNull();
      for (const button of within(row as HTMLElement).getAllByRole('button')) {
        const box = button.getBoundingClientRect();
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.right).toBeLessThanOrEqual(375);
      }
    }
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
  });
});
