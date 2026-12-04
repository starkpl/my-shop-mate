/// <reference types="vitest/config" />
import { tanstackRouter } from '@tanstack/router-plugin/vite';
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
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    // A time zone ahead of UTC, so tests catch code that uses the UTC date instead of the local
    // one (on CI the machine's zone is UTC, where the two are the same).
    env: { TZ: 'Europe/Warsaw' },
  },
});
