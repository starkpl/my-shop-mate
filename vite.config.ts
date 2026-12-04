/// <reference types="vitest/config" />
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import { playwright } from '@vitest/browser-playwright';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  // The app is served from https://<user>.github.io/my-shop-mate/ (GitHub Pages).
  base: '/my-shop-mate/',
  plugins: [
    // Must come before the React plugin: it generates src/routeTree.gen.ts from src/routes/.
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
      // Tests live next to the routes they test; they are not routes themselves.
      routeFileIgnorePattern: '\\.test\\.tsx?$',
    }),
    react(),
  ],
  test: {
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    // A time zone ahead of UTC, so tests catch code that uses the UTC date instead of the local
    // one (on CI the machine's zone is UTC, where the two are the same).
    env: { TZ: 'Europe/Warsaw' },
    projects: [
      {
        // Most tests: fast, in jsdom (a simulated DOM, no real layout).
        extends: true,
        test: {
          name: 'unit',
          environment: 'jsdom',
          exclude: ['**/node_modules/**', '**/*.browser.test.{ts,tsx}'],
        },
      },
      {
        // Layout tests (`*.browser.test.tsx`): real headless Chromium via Playwright, so CSS is
        // applied and element sizes are real (D-21). Needs `npx playwright install chromium` once.
        extends: true,
        test: {
          name: 'browser',
          include: ['src/**/*.browser.test.{ts,tsx}'],
          setupFiles: ['./src/test/browserSetup.ts'],
          browser: {
            enabled: true,
            headless: true,
            // Same zone as the Node tests above: env.TZ doesn't reach the browser.
            provider: playwright({ contextOptions: { timezoneId: 'Europe/Warsaw' } }),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
