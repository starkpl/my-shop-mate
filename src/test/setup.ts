// Adds DOM matchers such as toBeInTheDocument() to Vitest's expect.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { resetData } from './resetData';

// jsdom doesn't implement scrolling; the router calls it on navigation.
window.scrollTo = vi.fn();

// Every test starts with empty storage and collections.
beforeEach(resetData);

afterEach(() => {
  cleanup();
});
