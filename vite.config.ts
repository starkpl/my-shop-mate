/// <reference types="vitest/config" />
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import { playwright } from '@vitest/browser-playwright';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// The dark theme's --color-bg (src/styles/tokens.css): the installed app's splash screen and
// title bar. Dark is the default theme (D-17).
const darkBackground = '#121413';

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
    // Offline and installable (N1, N2, D-10). Only on `build`: the dev server has no service worker.
    // The manifest's scope and start_url default to `base`, so the app installs as /my-shop-mate/.
    VitePWA({
      // A new deploy's service worker installs and takes control straight away (skipWaiting,
      // clientsClaim), with no "update" prompt. An open page keeps running the old version until
      // it's next opened or reloaded, or until it needs an old route chunk the new worker has
      // deleted: then installStaleChunkReload() (src/data/staleChunkReload.ts) reloads it.
      registerType: 'autoUpdate',
      manifest: {
        name: 'MyShopMate',
        short_name: 'MyShopMate',
        description: 'A simple offline grocery list.',
        display: 'standalone',
        theme_color: darkBackground,
        background_color: darkBackground,
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      // The glob below already precaches every icon in public/; don't list them twice.
      includeManifestIcons: false,
      workbox: {
        // The whole app shell, including the icons from public/. Fonts: only the latin and latin-ext .woff2 files (English and
        // Polish text). The build also has the other subsets and .woff fallbacks, which this app's
        // text never loads, so they'd only make the first install bigger.
        globPatterns: ['**/*.{html,js,css,svg,png}', '**/*-latin-*.woff2'],
        // Workbox silently leaves out (with only a build warning) any file over 2 MiB, which would
        // break offline start. The main chunk is ~0.5 MB; if a file ever gets near the limit,
        // split it rather than raising this.
      },
    }),
  ],
  test: {
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    // A time zone ahead of UTC, so tests catch code that uses the UTC date instead of the local
    // one (on CI the machine's zone is UTC, where the two are the same).
    env: { TZ: 'Europe/Warsaw' },
    projects: [
      {
        // Most tests: fast, in happy-dom (a simulated DOM with CSS and media queries but no real layout,
        // D-29). src/test/setup.ts gives every test a 375 px phone window.
        extends: true,
        test: {
          name: 'unit',
          environment: 'happy-dom',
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
