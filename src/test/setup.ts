// Adds DOM matchers such as toBeInTheDocument() to Vitest's expect.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { resetData } from './resetData';

// jsdom doesn't implement scrolling; the router calls it on navigation.
window.scrollTo = vi.fn();
// Shopping mode scrolls the all-done banner into view. Stub it only where it's missing (jsdom):
// this file also runs in the browser project, whose real scrollIntoView a layout test checks.
if (typeof Element.prototype.scrollIntoView !== 'function') {
  Element.prototype.scrollIntoView = vi.fn();
}

// Every test starts with empty storage and collections.
beforeEach(resetData);

afterEach(() => {
  cleanup();
});
