---
name: run-app
description: Run MyShopMate and check a change in a real browser with the Playwright MCP — a ~375 px viewport, both themes, console errors, and no external requests. Use to run, start or screenshot the app, or to verify a UI change (AGENTS.md "Definition of done").
---

# Run and check the app

Use the **Playwright MCP** tools (`mcp__playwright__*`, load them with ToolSearch). If they aren't available, say so in the PR and list what the owner should check by hand. Don't skip the check silently.

## 1. Start the server

- **Dev** (most UI work): `npm run dev` with `run_in_background: true`. The URL is `http://localhost:5173/my-shop-mate/`. The `/my-shop-mate/` base path is required, because the app is served under it on GitHub Pages.
- **Production build** (PWA and offline work): `npm run build`, then `npm run preview` in the background. The URL is `http://localhost:4173/my-shop-mate/`.
- Routes use **hash history**, so pages are at `…/my-shop-mate/#/`, `…/#/lists`, `…/#/lists/2026-12-04` and so on.

## 2. Check at phone size

1. `browser_resize` to **375 × 812**, then `browser_navigate` to the route you changed.
2. `browser_snapshot` (use `boxes: true` to measure touch targets: ≥ 44 px, item rows 56 px) checks structure, roles and labels.
3. `browser_take_screenshot` with a **relative** filename like `.playwright-mcp/<screen>-dark.png`. Absolute paths outside the repo are refused. Look at it with the Read tool and compare it with the canvas artboard (docs/design.md).
4. `browser_console_messages` (level `warning`): there should be no errors.
5. Check there's no horizontal scroll: `document.documentElement.scrollWidth === 375`.

## 3. Check both themes

Dark is the default. To see light:

- Before slice 6 (no theme switch yet): `browser_evaluate` → `() => { document.documentElement.dataset.theme = 'light' }`, then take the screenshot again.
- From slice 6 on: tap the Appearance switch on `/#/lists`, or set `localStorage['msm:theme'] = 'light'` and reload.

Check that text is readable and nothing uses a hard-coded colour that only works in one theme.

## 4. Useful checks

- **No external requests** (fonts are self-hosted): `browser_evaluate` → `() => performance.getEntriesByType('resource').map(r => r.name)`. Every URL should be on `localhost`.
- **Fonts:** `await document.fonts.ready`, then list the fonts with `status === 'loaded'`. Expect Inter and Space Grotesk.
- **Fresh data:** app data is in localStorage under `msm:*` keys. `localStorage.clear()` then reload to start empty.
- **Offline (PWA):** use the preview server. Load once so the service worker installs (`await navigator.serviceWorker.ready`), then `browser_run_code_unsafe` with `await page.context().setOffline(true)`, and reload. In the same snippet, `(await page.context().newCDPSession(page)).send('Page.getInstallabilityErrors')` should return an empty list.
- **Safe areas (iPhone notch / home indicator):** in `browser_run_code_unsafe`, open a CDP session and send `Emulation.setSafeAreaInsetsOverride` with `{ insets: { top: 47, bottom: 34, left: 0, right: 0 } }`. Then check nothing sits under the top 47 px or the bottom 34 px, and that `document.documentElement.scrollHeight` doesn't grow on short pages.

## 5. Clean up

- `browser_close`, then stop the server you started: stop its background task (by task id), not with a broad `pkill -f vite`, which would also kill the owner's own dev servers and `vitest --watch`.
- `.playwright-mcp/` is gitignored. Never commit screenshots.
- In the PR's "How I verified it", say what you checked, at which size, and in which themes.
