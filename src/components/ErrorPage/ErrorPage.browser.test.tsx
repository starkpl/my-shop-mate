import { screen } from '@testing-library/react';
import { page } from 'vitest/browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderRoute } from '../../test/renderRoute';

// Make the list route's existence check fail, as it would if localStorage were blocked.
vi.mock('../../data/lists', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../data/lists')>()),
  listExists: () => Promise.reject(new Error('storage blocked')),
}));

/**
 * The root errorComponent renders in place of RootLayout, so it has to centre and width-limit
 * itself. happy-dom has no layout, so this runs in a real browser.
 */
describe('ErrorPage layout (real browser)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  async function renderErrorScreen() {
    renderRoute('/lists/2026-12-04', { inAppRoot: true });
    const heading = await screen.findByRole('heading', { level: 1, name: 'Something went wrong' });
    return { heading, main: screen.getByRole('main') };
  }

  it('is centred on a phone screen', async () => {
    await page.viewport(375, 812);
    const { heading, main } = await renderErrorScreen();

    const mainBox = main.getBoundingClientRect();
    expect(mainBox.width).toBe(375);
    expect(mainBox.height).toBeGreaterThanOrEqual(812);

    // The message block (heading to Reload button) sits in the middle of the screen, both ways:
    // as much space above the heading as below the button (a couple of px of rounding allowed).
    const top = heading.getBoundingClientRect();
    const bottom = screen.getByRole('button', { name: 'Reload' }).getBoundingClientRect();
    expect(Math.abs(top.left + top.width / 2 - 375 / 2)).toBeLessThan(2);
    expect(Math.abs(top.top - (812 - bottom.bottom))).toBeLessThan(2);
  });

  it('keeps the 480 px column, centred, on a wide screen', async () => {
    await page.viewport(1024, 768);
    const { main } = await renderErrorScreen();

    const mainBox = main.getBoundingClientRect();
    expect(mainBox.width).toBe(480);
    expect(mainBox.left).toBe((1024 - 480) / 2);
  });
});
