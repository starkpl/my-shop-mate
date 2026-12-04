// Adds DOM matchers such as toBeInTheDocument() to Vitest's expect.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { resetData } from './resetData';
import { setViewportWidth } from './viewport';

// Every test starts with empty storage and collections.
beforeEach(resetData);
// Unit tests see a phone by default (the app is mobile-first); a desktop test widens it first.
beforeEach(() => setViewportWidth(375));

afterEach(() => {
  cleanup();
});
