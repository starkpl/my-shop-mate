import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import indexHtml from '../../index.html?raw';
import { setTheme, themeColors, useTheme } from './theme';

const root = document.documentElement;
const themeColorMeta = () => document.querySelector('meta[name="theme-color"]');

/** The inline pre-paint script in index.html (the only <script> without a src). */
function runInlineThemeScript(): void {
  const script = indexHtml.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  if (!script) throw new Error('Inline theme script not found in index.html');
  // Our own index.html script, run as the browser would run it before the bundle.
  new Function(script)();
}

describe('theme', () => {
  beforeEach(() => {
    // index.html's meta tag, with its dark fallback value.
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = themeColors.dark;
    document.head.append(meta);
  });
  afterEach(() => themeColorMeta()?.remove());

  describe('useTheme', () => {
    it('is dark when nothing is stored', () => {
      const { result } = renderHook(() => useTheme());
      expect(result.current).toBe('dark');
    });

    it('is dark when the stored value is invalid', () => {
      localStorage.setItem('msm:theme', 'blue');
      const { result } = renderHook(() => useTheme());
      expect(result.current).toBe('dark');
    });

    it('reads a stored light theme', () => {
      localStorage.setItem('msm:theme', 'light');
      const { result } = renderHook(() => useTheme());
      expect(result.current).toBe('light');
    });

    it('updates when setTheme is called', () => {
      const { result } = renderHook(() => useTheme());
      act(() => setTheme('light'));
      expect(result.current).toBe('light');
      act(() => setTheme('dark'));
      expect(result.current).toBe('dark');
    });

    it('follows a change made in another tab, also when no component uses the theme', () => {
      localStorage.setItem('msm:theme', 'light');
      window.dispatchEvent(new StorageEvent('storage', { key: 'msm:theme' }));
      expect(root.dataset.theme).toBe('light');
      expect(themeColorMeta()?.getAttribute('content')).toBe(themeColors.light);
    });

    it('re-renders on a change made in another tab', () => {
      const { result } = renderHook(() => useTheme());
      act(() => {
        localStorage.setItem('msm:theme', 'light');
        window.dispatchEvent(new StorageEvent('storage', { key: 'msm:theme' }));
      });
      expect(result.current).toBe('light');
      expect(root.dataset.theme).toBe('light');
    });
  });

  describe('setTheme', () => {
    it('stores the theme and applies it to the page', () => {
      setTheme('light');
      expect(localStorage.getItem('msm:theme')).toBe('light');
      expect(root.dataset.theme).toBe('light');
      expect(root.style.colorScheme).toBe('light');
      expect(themeColorMeta()?.getAttribute('content')).toBe(themeColors.light);

      setTheme('dark');
      expect(localStorage.getItem('msm:theme')).toBe('dark');
      expect(root.dataset.theme).toBe('dark');
      expect(root.style.colorScheme).toBe('dark');
      expect(themeColorMeta()?.getAttribute('content')).toBe(themeColors.dark);
    });
  });

  describe('inline script in index.html', () => {
    it('applies dark when nothing is stored', () => {
      runInlineThemeScript();
      expect(root.dataset.theme).toBe('dark');
      expect(root.style.colorScheme).toBe('dark');
      expect(themeColorMeta()?.getAttribute('content')).toBe(themeColors.dark);
    });

    it('applies a stored light theme', () => {
      localStorage.setItem('msm:theme', 'light');
      runInlineThemeScript();
      expect(root.dataset.theme).toBe('light');
      expect(root.style.colorScheme).toBe('light');
      expect(themeColorMeta()?.getAttribute('content')).toBe(themeColors.light);
    });

    it('applies dark when the stored value is invalid', () => {
      localStorage.setItem('msm:theme', 'LIGHT');
      runInlineThemeScript();
      expect(root.dataset.theme).toBe('dark');
      expect(themeColorMeta()?.getAttribute('content')).toBe(themeColors.dark);
    });
  });
});
