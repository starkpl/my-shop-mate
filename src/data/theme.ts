import { useSyncExternalStore } from 'react';
import type { Theme } from './types';

/*
 * The theme preference (N5, D-17): the one persisted value that doesn't go through TanStack DB,
 * because the inline script in index.html must read it before the bundle loads. This file is the
 * only code that touches the key; the inline script mirrors `readStoredTheme` and `applyTheme`.
 */

const STORAGE_KEY = 'msm:theme';

/**
 * Each theme's `--color-bg`, for `<meta name="theme-color">` (the browser and status bar colour),
 * which can't use CSS variables. tokens.test.ts checks these against tokens.css.
 */
export const themeColors: Record<Theme, string> = {
  dark: '#121413',
  light: '#f6f6f2',
};

/** The stored theme. Missing, invalid or unreadable (storage blocked) means dark. */
function readStoredTheme(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

/** Puts the theme on the page: `<html data-theme>`, `color-scheme` and the theme-color meta tag. */
function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[theme]);
}

// Components using useTheme() subscribe here; setTheme() tells them the value changed.
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

/**
 * Another tab changed the theme: apply it here too. `key` is null when storage was cleared.
 * Listening from the start (not only while a component uses the theme) keeps the page in step on
 * every screen, so the switch never shows a theme the page doesn't have.
 */
window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  applyTheme(readStoredTheme());
  notify();
});

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The active theme. Every component using it re-renders when `setTheme` changes it. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, readStoredTheme);
}

/** Switches the theme straight away and remembers it on this device. */
export function setTheme(theme: Theme): void {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage blocked: keep the page in step with useTheme(), which reads storage. The lists live
    // in storage too, so the app can't work like this anyway.
    return;
  }
  applyTheme(theme);
  notify();
}
