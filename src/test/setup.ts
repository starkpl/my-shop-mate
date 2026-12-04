// Adds DOM matchers such as toBeInTheDocument() to Vitest's expect.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { resetData } from './resetData';
import { setViewportWidth } from './viewport';

// The router scrolls to the top on navigation. Stubbed so a browser layout test's own scrolling
// (ListPage.browser.test.tsx) isn't undone by a late scroll reset.
window.scrollTo = vi.fn();

// Every test starts with empty storage and collections.
beforeEach(resetData);
// Unit tests see a phone by default (the app is mobile-first); a desktop test widens it first.
beforeEach(() => setViewportWidth(375));

afterEach(() => {
  cleanup();
});
