// The Playwright provider types cdp() as its CDP session, with send() (D-21).
/// <reference types="@vitest/browser-playwright" />
import { screen } from '@testing-library/react';
import { cdp, page } from 'vitest/browser';
import { afterEach, describe, expect, it } from 'vitest';
import { renderRoute } from '../../test/renderRoute';
import { seedLists } from '../../test/seed';

const width = 375;
const height = 812;

/** Safe-area insets like an iPhone's notch and home indicator (env(safe-area-inset-*)). */
async function emulateInsets(top: number, bottom: number) {
  await cdp().send('Emulation.setSafeAreaInsetsOverride', {
    insets: { top, topMax: top, bottom, bottomMax: bottom, left: 0, right: 0 },
  });
}

/** Renders `path` on a phone screen, in a `<div id="root">` as index.html mounts the app. */
async function renderPage(path: string) {
  await page.viewport(width, height);
  return renderRoute(path, { inAppRoot: true });
}

/** True when the document can't be scrolled: its content fits the window exactly. */
function pageDoesNotScroll() {
  return document.documentElement.scrollHeight === window.innerHeight;
}

/**
 * The full-height layout needs real layout (happy-dom has none). A page whose content fits the
 * screen fills it and doesn't scroll, with or without safe-area insets (#31, D-31).
 */
describe.each([
  { insets: 'no insets', top: 0, bottom: 0 },
  { insets: 'notch and home indicator insets', top: 47, bottom: 34 },
])('full-height pages with $insets (real browser)', ({ top, bottom }) => {
  afterEach(async () => {
    await emulateInsets(0, 0);
  });

  it('All lists fills the screen, settings at the bottom, without scrolling', async () => {
    await emulateInsets(top, bottom);
    await seedLists({ '2026-12-05': [], '2026-12-04': ['Milk', 'Bread'] });
    await renderPage('/lists');

    const data = await screen.findByRole('region', { name: 'Data' });
    // The emulated insets reach the CSS.
    expect(getComputedStyle(document.body).paddingTop).toBe(`${top}px`);
    expect(getComputedStyle(document.body).paddingBottom).toBe(`${bottom}px`);
    await expect.poll(pageDoesNotScroll).toBe(true);
    // The last section sits at the bottom of the screen, just above the bottom inset.
    const gap = height - bottom - data.getBoundingClientRect().bottom;
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThan(40);
    expect(screen.getByRole('heading', { level: 1 }).getBoundingClientRect().top).toBeGreaterThan(
      top,
    );
  });

  it('a short list does not scroll, and the "Start shopping" bar reaches the bottom edge', async () => {
    await emulateInsets(top, bottom);
    await seedLists({ '2026-12-05': ['Milk'] });
    await renderPage('/lists/2026-12-05');

    const shop = await screen.findByRole('link', { name: 'Start shopping' });
    await expect.poll(pageDoesNotScroll).toBe(true);
    expect(shop.parentElement?.getBoundingClientRect().bottom).toBe(height);
    expect(shop.getBoundingClientRect().bottom).toBeLessThanOrEqual(height - bottom);
  });

  it('the empty state fills the screen without scrolling', async () => {
    await emulateInsets(top, bottom);
    await renderPage('/');

    await screen.findByRole('main');
    await expect.poll(pageDoesNotScroll).toBe(true);
  });

  it('shopping mode with a short list does not scroll', async () => {
    await emulateInsets(top, bottom);
    await seedLists({ '2026-12-05': ['Milk'] });
    await renderPage('/lists/2026-12-05/shop');

    await screen.findByRole('link', { name: /done/i });
    await expect.poll(pageDoesNotScroll).toBe(true);
  });
});
