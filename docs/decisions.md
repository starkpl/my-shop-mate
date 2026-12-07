# Decision log

Short records of decisions and the reasons behind them. Newest at the bottom. To change a decision, add a new entry that supersedes the old one (mark the old one "Superseded by D-xx") rather than rewriting history.

Format: **Decision**, **Why**, and optionally **Consequences** / **Alternatives considered**.

---

### D-01 — Frontend-only, data in the browser (2026-12-04)

**Decision:** No backend. All data is stored locally in the browser.
**Why:** A single user and personal use. A backend adds cost and complexity without solving the offline problem.
**Consequences:** Data is tied to one browser until export/import exists (roadmap slice 8).

### D-02 — React + TypeScript + Vite (2026-12-04)

**Decision:** React with strict TypeScript, built with Vite.
**Why:** A mainstream, well-supported stack. Vite is the standard React tooling.
**Consequences:** Code should be idiomatic, modern React (function components, hooks) and follow good patterns without overengineering.

### D-03 — Mobile-first, no hover interactions (2026-12-04)

**Decision:** Design for phones first. Every action is reachable by tap; the "copy to current list" button is always visible.
**Why:** The app is mainly used in a shop on a phone, and touch screens have no hover.

### D-04 — Duplicate rule: trim + case-insensitive (2026-12-04)

**Decision:** Two item names are the same if they are equal after `trim()` and lower-casing. Checked items count too.
**Why:** Simple and covers the common cases ("Milk" vs "milk "). Fuzzy matching (plurals, typos) is not needed yet.

### D-05 — Current list = newest list (2026-12-04)

**Decision:** The current list is derived as the list with the latest date. It's not a stored flag.
**Why:** No extra state to keep in sync. Creating a new list automatically makes it current.

### D-06 — One list per date; the date is the list id (2026-12-04)

**Decision:** List id = local date `YYYY-MM-DD`. "New list" when today's list exists just navigates to it.
**Why:** The owner doesn't need multiple trips per day. Using the date as the id enforces the rule structurally and gives readable URLs.
**Alternatives considered:** UUID ids with a uniqueness check: more code, same result.

### D-07 — Previous lists are editable (for now) (2026-12-04)

**Decision:** Previous lists support add, tick, delete and copy, just like the current list.
**Why:** Simplest to build. Read-only may be revisited later.

### D-08 — TanStack DB for persistence (2026-12-04)

**Decision:** Use TanStack DB (`@tanstack/react-db`) collections with `localStorageCollectionOptions`.
**Why:** The owner already knows some TanStack libraries. TanStack DB gives typed collections, reactive `useLiveQuery` and optimistic mutations, with persistence built in. The data is tiny (text only), so localStorage capacity isn't a concern.
**Consequences:** At the time of writing TanStack DB is a 1.0 release candidate. All usage stays inside `src/data/` so it can be swapped out if needed.
**Alternatives considered:** Dexie (IndexedDB), a good fallback; plain localStorage + `useSyncExternalStore`, more hand-written code. TanStack DB's `indexedDBCollectionOptions` is an easy upgrade path if localStorage ever becomes limiting.

### D-09 — TanStack Router, file-based, hash history (2026-12-04)

**Decision:** TanStack Router with file-based routes and hash history.
**Why:** Type-safe params, familiar to the owner, conceptually close to the Angular router. Hash history makes deep links and refreshes work on GitHub Pages (static hosting, no rewrites) and in the offline PWA.
**Alternatives considered:** Browser history with a `404.html` copy of `index.html`, which works but is hacky. No router at all: loses linkable lists and back-button support.

### D-10 — Offline via PWA (vite-plugin-pwa) (2026-12-04)

**Decision:** A service worker precaches the app shell; the app is installable. It calls `navigator.storage.persist()`.
**Why:** Storing data locally isn't enough. The app itself must start with no signal (the core problem). Installing it and requesting persistent storage reduce the risk of iOS Safari evicting data.

### D-11 — Plain CSS + CSS Modules (2026-12-04)

**Decision:** No UI or component library; CSS Modules with CSS variables for theming.
**Why:** The UI is tiny and meant to be minimal. This avoids dependencies and keeps the code plain React and CSS.

### D-12 — Testing with Vitest + React Testing Library (2026-12-04)

**Decision:** Unit tests for `src/lib`, component and flow tests with RTL. End-to-end tests (Playwright) are not planned for now.
**Why:** Fast, integrates with Vite, and tests behaviour from the user's point of view.

### D-13 — Hosting on GitHub Pages via GitHub Actions (2026-12-04)

**Decision:** Every push to `main` that passes CI deploys to GitHub Pages.
**Why:** Free, HTTPS (required for service workers), and close to the code.

### D-14 — Agent-driven development via GitHub Issues (2026-12-04)

**Decision:** Work is split into thin slices ([roadmap](roadmap.md)), each a GitHub Issue implemented by a coding agent in its own branch and PR. Rules for agents are in [AGENTS.md](../AGENTS.md).
**Why:** Small, reviewable increments; the owner reviews and merges.

### D-15 — Visual design lives in a Claude Design canvas (2026-12-04)

**Decision:** The screens are designed on a Claude Design canvas (a claude.ai artifact), linked from [design.md](design.md). The canvas is the source of truth for look and layout. The token table in design.md is a copy of its colours, fonts and sizes kept in the repo, and `src/styles/` implements those tokens.
**Why:** The owner wants designs before building. A canvas gives clickable mockups the owner can comment on and edit directly, and the owner's own agent sessions can read and update it through the claude-artifacts connector.
**Consequences:** The canvas is private to the owner's account, so other people and CI agents can't open it. They work from the token table instead. When the canvas changes, the token table and `src/styles/` have to be updated by hand. Behaviour still comes from [product.md](product.md), which wins on any conflict.
**Alternatives considered:** Figma, which needs another tool and account and isn't reachable by the agents. Mockups as HTML files in the repo, which are versioned but harder to view and comment on.

### D-16 — Shopping mode is its own route (2026-12-04)

**Decision:** The focused, tick-only shopping view (R11, R12) is a separate route, `/lists/$listId/shop`, with its own component. It is not a toggle inside the list view. It exists only for the current list: a previous list's `/shop` URL redirects to its normal view.
**Why:** The mode lives in the URL, so it survives a reload (common when the phone locks in a shop) and the back button leaves it. A separate component keeps the list view free of "if shopping mode" branches. You only shop from the current list, so offering the mode on old lists adds UI with no use.
**Alternatives considered:** A `?mode=shop` search param on the list route, which also keeps the mode in the URL but mixes two layouts in one component. A toggle saved in localStorage, which adds stored UI state.

### D-17 — Dark theme by default, manual light/dark switch (2026-12-04)

**Decision:** Two themes, dark and light. Dark is the default, regardless of `prefers-color-scheme`. The user switches under "Appearance" on the All lists screen. Themes are CSS variables keyed on `<html data-theme>`. The choice lives in a plain localStorage key read by an inline script before first paint, and React reads it via a small `useSyncExternalStore` hook in `src/data/theme.ts`.
**Why:** The owner prefers dark and wants it as the default. Supporting both themes keeps the styling disciplined: every colour goes through design tokens and CSS variables. Setting the attribute before React loads avoids a flash of the wrong theme.
**Consequences:** This is the one persisted value that doesn't go through TanStack DB: the inline script has to read it before any JS bundle loads, and a TanStack DB collection's storage format isn't meant to be read by hand. It's still accessed only from `src/data/`. Every UI change has to be checked in both themes. This supersedes the earlier "respect `prefers-color-scheme`" guideline in architecture.md.
**Alternatives considered:** Following `prefers-color-scheme` only: no code, but light for most people and no override. A third "System" option: easy to add later, not needed now. Storing the theme in a TanStack DB collection: consistent, but can't be read before React starts, so the wrong theme would flash.

### D-18 — AI code review in a separate session; the owner merges (2026-12-04)

**Decision:** Each PR gets an AI self-check from the authoring agent (`/code-review medium --fix` inside `/work-issue`), then an independent AI review in a fresh session (`/code-review high <n> --comment`), then the owner's review. `/steward` addresses comments. High-risk slices (1, 8) may also get `/code-review ultra`, and slice 8 gets `/security-review`. The flow is described in [AGENTS.md](../AGENTS.md#code-review).
**Why:** An agent reviewing its own work in the same context tends to agree with its own choices, so a fresh session finds more. Inline PR comments keep the AI and human review in one place. The owner's time goes to behaviour, scope and the React notes, rather than hunting bugs.
**Consequences:** AI approval is never a merge requirement; only CI (once it exists) and the owner's merge gate `main`.
**Alternatives considered:** An automatic review on every PR via a GitHub Action (`anthropics/claude-code-action`): needs an API key secret and costs money per run, so it's not worth it for 8 slices. Revisit if PRs arrive faster than the owner can review them.

_Partly superseded by D-28: the independent review now runs inside `/work-issue` as a fresh subagent, and the self-check is gone._

### D-19 — Prettier formats everything; small improvements go into the slice PR (2026-12-04)

**Decision:** Prettier formats all files, Markdown docs included, and `npm run check` (so CI) fails on unformatted files. Small tooling and docs improvements found while working on a slice (a script, a doc gap, a skill fix) go into that slice's PR and are listed in its summary, rather than in separate PRs.
**Why:** One formatter for everything means no style discussions and no reformatting noise in later diffs. The owner reviews every PR, so fewer, slightly broader PRs cost less review time than many tiny ones.
**Consequences:** Feature work outside the issue still goes to Follow-ups (AGENTS.md "Workflow"). The one-time formatting of the docs happened in PR #9.

### D-20 — Follow-ups go to issues, AI comments are marked, review rounds are capped, `main` is protected (2026-12-04)

**Decision:** Follow-ups for a later slice are posted as comments on that slice's issue; unassigned ones go to the roadmap's "Later" list. AI-written PR comments start with `🤖 AI review:` / `🤖 AI author:`. "Important" findings must be fixed or answered; nits are optional; at most one re-review per PR. A ruleset on `main` requires a PR and a green `check` job, with no bypass. See AGENTS.md "Follow-ups and later slices" and "Code review".
**Why:** The process check after slices 1–2 found that follow-ups lived only in merged PR descriptions, which the next agent doesn't read. It also found that AI comments were indistinguishable from the owner's (agents post through the owner's account), and that PR #9 spent three review rounds on optional nits. The ruleset turns "never push to `main`" from a rule agents follow into one GitHub enforces.
**Consequences:** Docs-only changes also go through a PR. There's no bypass, because agents use the owner's account, so an owner bypass would also let agents through.

### D-21 — Vitest browser mode for layout tests (2026-12-04)

**Decision:** Tests that must check real layout (sizes, positions, centring) are named `*.browser.test.tsx` and run in headless Chromium through Vitest browser mode (`@vitest/browser-playwright`), as a second Vitest project. Every other test stays in jsdom (happy-dom since D-29). CI installs Chromium before `npm run check`.
**Why:** jsdom has no layout engine, so a CSS bug (here, the root error screen losing its centring when it renders outside `RootLayout`) can't be caught there. Browser mode reuses the same test files, RTL queries and `vi.mock`, and gives real `getBoundingClientRect()` values.
**Consequences:** Two new dev dependencies (`@vitest/browser-playwright`, `playwright`). Each machine needs `npx playwright install chromium` once, and CI takes a little longer. This isn't end-to-end testing (D-12 still holds): it renders components with the router and mocks, not the built app.
**Alternatives considered:** Checking layout only by hand with the Playwright MCP, which isn't repeatable and can't easily force an error. Separate Playwright E2E tests, which need a running server and are more than this needs.

### D-22 — Desktop: sidebar layout from 960 px, CSS-only, no desktop artboard (2026-12-04)

**Decision:** From 960 px viewport width, the app shows a centred container (max 1080 px) with a sidebar of all lists next to the selected list (R13). A TanStack Router layout route around `/lists` and `/lists/$listId` renders the sidebar, and CSS media queries alone decide whether it's visible. URLs don't change. Shopping mode stays without the sidebar. Slice 9 builds it from the existing tokens and components, without a desktop artboard on the canvas.
**Why:** The owner also uses the app on a laptop to plan the week's shopping, where going back and forth between All lists and a list is slow. A layout route keeps one URL scheme for both layouts, so links, Back and reload behave the same everywhere. CSS-only visibility avoids JS viewport state, layout jumps and resize handling. Capping the width keeps lines readable. Shopping mode is about focus, so the sidebar would only distract.
**Consequences:** Below 960 px nothing changes. The list-of-lists rendering is shared between the All lists screen and the sidebar. The desktop look is the implementing agent's choice within the tokens; the owner reviews it and may add a canvas artboard afterwards.
**Alternatives considered:** A JS `matchMedia` hook choosing between two component trees: more code, and a layout flash on start. A separate desktop route set: duplicated routes and links. Full-width layout: unreadably long rows on big screens.

_Renumbered during slice 7: this entry was first published as a second "D-21". Its content is unchanged._

### D-23 — PWA details: auto-update, generated icons, safe areas (2026-12-04)

**Decision:** The service worker is generated by `vite-plugin-pwa` (`generateSW`) with `registerType: 'autoUpdate'` and the plugin's injected register script, with no "update available" prompt. It precaches only the latin and latin-ext `.woff2` font files. The icons are PNGs rendered from one SVG (`public/favicon.svg`) by `npm run icons`, a small script using the Playwright Chromium that is already a dev dependency. The installed app uses `viewport-fit=cover` with `env(safe-area-inset-*)` padding.
**Why:** The app has no server data that could go stale, so silently switching to a new version is safe and needs no UI. The injected script means no runtime dependency (`workbox-window`). Precaching the unused font subsets would only make the first install bigger. Rendering icons with Playwright avoids a new dependency (the usual `@vite-pwa/assets-generator` brings in `sharp`) and keeps the icon reproducible from source. Without `viewport-fit=cover` an installed iPhone app gets letterboxed bars; with it and the insets the app uses the full screen and nothing hides under the notch or home indicator.
**Consequences:** The new version takes control as soon as it's installed, but an open page keeps running the old one until it's next opened or reloaded. Because the old precached files are deleted, a page that then lazy-loads a route chunk reloads itself (`installStaleChunkReload()`, on Vite's `vite:preloadError`). With local-only data nothing is lost. The dark colours are copied into the manifest, the theme-color meta and the icons; `tokens.test.ts` checks the copies match `tokens.css`. The PNGs are committed and must be regenerated when the SVG changes. Full-height layouts fill the window through a flex column rather than `100dvh` (D-31 replaces the earlier `--app-min-height`).
**Alternatives considered:** `registerType: 'prompt'` with an update toast: more UI, out of scope. Hand-made PNGs: not reproducible. Leaving out `viewport-fit=cover`: simpler, but the installed app looks boxed in on iPhones.

### D-24 — Shopping mode moves ticked items to the bottom after a delay (2026-12-04)

**Decision:** In shopping mode, ticked items move below the unticked ones, under an "In the basket · N" label (a change to R11, which used to say "checked items stay in place"). Both groups keep the list's order (custom since D-25). A freshly ticked item stays in place for 1 s; one shared timer means several quick ticks move together. Unticking from the bottom group moves the item back at once. Both moves are animated (about 250 ms) with React's built-in `<ViewTransition>`, which uses the browser's View Transitions API; it's instant with reduced motion or where the API is missing. This is display-only: a pure partition function plus UI state in `ShoppingPage`, with no stored field. The normal list view keeps R7 (checked items stay in place).
**Why:** In the shop the owner wants what's still to get at the top. The delay guards against mis-taps: the item stays where the finger was long enough to notice and untick it, and rows don't jump under the finger while ticking quickly. The animation shows where the item went, so it's easy to find and untick. Keeping the original order needs no data change. The normal view is for planning, where a stable order matters more.
**Consequences:** Shopping mode needs keyboard focus to survive the reorder (keyed rows in one list). The delay length may need tuning after real use.
**Alternatives considered:** Moving immediately: simpler, but a mis-tapped item jumps away. A hand-written FLIP animation or an animation library: more code or a dependency, when React and the browser already do it. Ordering ticked items by tick time: needs a `checkedAt` field, a storage migration and an export format change. No divider: less clear where the ticked group starts.

### D-25 — Reorder by drag handle with dnd-kit; optional `sortKey`, no migration (2026-12-04)

**Decision:** Items are reordered in the normal list view by dragging a handle on each row (R14), built with `@dnd-kit/core` + `@dnd-kit/sortable`. Each item gets an optional `sortKey` (lower first). Items without one fall back to `-Date.parse(createdAt)`, which is the old newest-first order. New and copied items get a key below the list's smallest. A drop writes one item's key (the midpoint between its neighbours); the list is renumbered only when floating-point precision runs out. Shopping mode uses the same order but can't reorder.
**Why:** A drag handle is the familiar mobile pattern for reordering. Starting the drag only from the handle keeps scrolling and tap-to-tick intact. dnd-kit is stable, and covers touch, mouse, keyboard and screen-reader announcements; native HTML drag-and-drop doesn't work on touch screens. The optional key with a fallback needs no storage migration and no `schemaVersion` bump, and a drop touches one item instead of the whole list.
**Consequences:** A new runtime dependency (dnd-kit). The export format (slice 8) carries the optional `sortKey`. Rows on previous lists hold four controls (checkbox, Copy, handle, delete), which needs checking at 375 px.
**Alternatives considered:** A separate reorder mode: cleaner rows, but an extra mode to enter and leave. Up/down buttons: no dependency, but many taps for long moves. Long-press on the whole row: conflicts with tap-to-tick and scrolling. A required `order` field with a migration: more code for the same result. The pre-1.0 `@dnd-kit/react`: API still changing.

### D-26 — Shopping mode rows are the same size as the normal view's (2026-12-04)

**Decision:** Shopping mode's item rows use the normal list view's sizes: 56 px rows, 17 px text, a 24 px checkbox and the same list card (16 px radius, 16 px side margins). This changes R11, which used to say rows and text are larger in shopping mode. The header, progress bar and Done button keep their size.
**Why:** The owner found that the larger rows show fewer items on the screen, which matters more in the shop than bigger tap targets. The normal rows already meet the touch-target minimum (N4).
**Consequences:** The canvas's Shopping screen was updated to match. The divider label's side padding went from 20 px to 16 px, so it lines up with the checkboxes.
**Alternatives considered:** A compact/large setting: more UI for one user's preference. Shrinking only the text: the rows would still take the extra space.

### D-27 — Edit an item by long-pressing its row (2026-12-04)

**Decision:** In the normal list view, a 500 ms long press on an item's label opens its name in an input in place (R15). Moving more than 10 px or `pointercancel` cancels the press, so scrolling never edits, and a short tap still ticks (R7). The click after a long press is swallowed. Keyboard users press F2 on the focused checkbox, and screen readers hear this from a shared `aria-describedby` hint. Enter or blur saves the trimmed name; Escape cancels; an empty or unchanged name writes nothing. While editing, Copy, the drag handle and delete are hidden. `renameItem` writes only `name`, so position, checked state and the data model are unchanged. Editing has no duplicate check, and shopping mode has no editing.
**Why:** The owner chose long-press: it adds no button to rows that already hold up to four controls (checkbox, Copy, handle, delete; D-25), and it keeps the whole row a large tap target for ticking. Saving on blur matches how mobile note and checklist apps behave when you tap away or close the keyboard.
**Consequences:** The gesture isn't visible on screen; the owner accepts that for a personal app, and screen-reader users get the hint. The label needs `user-select: none`, `-webkit-touch-callout: none` and a `contextmenu` guard so phones don't select text or open menus. A small `useLongPress` hook, with no new dependency. D-25 rejected long-press for _dragging_ because it fights tap-to-tick and scrolling; here the press is cancelled by movement and doesn't start a drag, and dragging still starts only from the handle.
**Alternatives considered:** Tap the name to edit, with only the checkbox ticking (the Google Keep pattern): discoverable, but it changes R7 and shrinks the tick target. A pencil button per row: discoverable, but five controls on previous lists is too tight at 375 px. A "⋯" menu with Edit and Delete: an extra tap for delete.

### D-28 — The independent review runs inside `/work-issue`; only decisions reach the PR (2026-12-04)

**Decision:** `/work-issue` spawns a fresh `general-purpose` subagent (not a fork) to review the committed branch with `/code-review high`. The reviewer labels each finding **fix** or **decision**. The author fixes every Important **fix** finding (and cheap nits), with at most one re-review of the fix commits. It opens the PR with a "Review" section listing every finding and its outcome. Only **decision** findings are posted, as one PR review with inline `🤖 AI review:` comments, each with what the PR does now, the options and a recommendation. A reply is the owner's answer; resolving the thread keeps the PR as it is. `/steward` in the same session applies the answers. This replaces the self-check (`/code-review medium --fix`) and the separate reviewer session from D-18.
**Why:** In the old flow, a second session posted every finding as a PR comment. Most were fixed without any input from the owner, and the owner then had to find the one or two that needed a choice among many already-resolved threads. A subagent gives the same fresh context as a separate session, without the owner switching sessions, and the PR shows only what needs the owner.
**Consequences:** One command per slice up to the PR. The review costs a subagent run inside `/work-issue`. The author both receives and triages the findings, so the reviewer, not the author, decides what counts as a decision; the author may only move a finding to **fix** by citing the doc that settles it. All findings stay visible in the PR description. The owner can still ask for a second opinion with `/code-review high <n> --comment` in a fresh session, and high-risk slices keep `/code-review ultra` and `/security-review` (D-18).
**Alternatives considered:** Keep the second session and have it post only decision findings: still two sessions to run. Ask the owner with AskUserQuestion during `/work-issue`: blocks an unattended run, and the answers aren't recorded on the PR. Let the author fix everything, decisions included, with its recommendation: quicker, but the owner would only find the choice by reading the diff.

### D-29 — Unit tests run in happy-dom instead of jsdom (2026-12-05)

**Decision:** The `unit` Vitest project uses happy-dom as its simulated DOM instead of jsdom. `src/test/setup.ts` sets a 375 px window before every test, so tests see the phone layout. A test of the desktop layout calls `setViewportWidth(1280)` (`src/test/viewport.ts`) before rendering. Real layout (sizes, positions) is still checked in browser tests (D-21).
**Why:** From slice 9 the layout depends on a CSS media query (D-22). Vitest processes the CSS Modules in tests (`css: true`), and jsdom 31 evaluates media queries against a fixed 1024 px window that can't be changed. Every jsdom test would see the desktop layout, and the phone, which is the main way the app is used, couldn't be tested there at all. happy-dom evaluates media queries against a window size a test can set, so fast RTL tests cover both layouts. The existing suite passed almost unchanged: 187 of 188 tests passed as they were, and one assertion on `text-decoration-line` became one on the `text-decoration` shorthand.
**Consequences:** One dev dependency swapped (`jsdom` → `happy-dom`). happy-dom implements less of the spec than jsdom, so a missing API can turn up later; such a test moves to the browser project or stubs the API. happy-dom works out an element's styles when they're first read, so `setViewportWidth()` must be called before rendering, not while a page is on screen.
**Alternatives considered:** Keep jsdom and have a test-only Vite plugin switch off the media query: jsdom would never see the desktop layout, and sidebar tests would need `hidden: true` queries. Test the sidebar only in browser tests: realistic but slow, and more browser tests than "keep these few". Run the whole suite in browser mode: much slower, and too big a change for one slice.

### D-30 — Export / import: one JSON file, validated, replaces everything after a native dialog (2026-12-05)

**Decision:** Export writes `{ app: "myshopmate", schemaVersion: 1, exportedAt, lists, items }` with only the stored fields. Import checks the whole file in a pure function (`parseBackup` in `src/lib/backup.ts`) and builds new objects with only the known fields, so nothing unexpected from the file reaches storage. It then asks for confirmation in a native modal `<dialog>` and replaces all lists and items in **one TanStack DB transaction** across both collections. The Data section is one component, rendered on All lists (phone) and in the sidebar (wide screen). After an import the app opens All lists.
**Why:** The file is untrusted, so validation is strict and stops at the first problem, with a message the user can act on. Replace rather than merge keeps the rule simple (the issue rules merging out). `<dialog>` with `showModal()` gives focus handling, Escape and a backdrop for free, with no dependency; Cancel is focused first so a stray Enter can't replace data. One transaction means live queries never show old items under new lists. Items are written before lists, because that write is the bigger one and the more likely to fail when storage is full; then nothing has changed. The open list may not exist after an import, so the app goes to All lists.
**Consequences:** Each collection writes its whole localStorage key at once, but two keys can't be written atomically: if the second (lists) write fails after the first succeeded, the items are replaced and the lists aren't. It's unlikely (the lists key is tiny) and noted here rather than guarded. Files over 5 MB are refused before reading (localStorage's whole quota). TanStack DB rows carry virtual fields (`$key`, `$origin`…), so the export copies only the stored ones. A later `schemaVersion` needs a migration in `parseBackup`.
**Alternatives considered:** `window.confirm()`, simplest but unstyled and blocking. An inline confirmation inside the section, with no modal, which is easy to miss in the sidebar. Deleting and inserting in separate writes, which can leave a half-imported state on screen.

### D-31 — Full height from the window, not from `100dvh` (2026-12-05)

**Decision:** Pages get their full height from the window: `html { height: 100% }`, a body with `min-height: 100%` (its safe-area padding included) laid out as a flex column, and `#root`, `RootLayout` and the full-height pages (All lists, the status pages, the desktop pane) grow with `flex-grow` to fill it. The `--app-min-height` variable (`100dvh` minus the insets) is gone. The sticky desktop sidebar is the one exception: it is capped at `100dvh` minus the insets with `max-height`, inside a grid cell that stretches to the row the pane sizes, so the viewport unit never sets the page's height.
**Why:** In the installed app on Android (#31), every page scrolled a little past its content, by about the height of the navigation bar: Chrome's `100dvh` came out taller than the window there. Chrome on Android draws edge-to-edge since Chrome 135, and the viewport units and the safe-area insets don't always match the area the page actually gets. A percentage height follows the window the page really has, so the page can't be taller than the screen when its content fits.
**Consequences:** The full height depends on the chain body → `#root` → `RootLayout` → page all being flex columns; a new wrapper in between must pass the height on (`flex-grow: 1` with `display: flex; flex-direction: column`). `renderRoute()` renders into a `#root`, so browser tests see the same column as the app. In a mobile browser tab the page fills the screen with the toolbar shown, so a short page leaves a small gap at the bottom while the toolbar is hidden; the installed app has no toolbar. Headless Chromium computes `100dvh` correctly, so the Android quirk itself can't be reproduced in a test; the browser test checks that pages fit the screen with emulated insets.
**Alternatives considered:** `100svh` or `100lvh`: the same family of units, with no guarantee they match the window in Chrome's edge-to-edge mode. `env(safe-area-max-inset-bottom)` and the other Chrome-only fixes: they tune the inset, not the unit that is too tall. Making a scrolling pane instead of the document: it would break the sticky "Start shopping" bar and the scroll-padding that relies on the document scrolling.

### D-32 — An unstarted current list moves to today; "started" means a ticked item (2026-12-07)

**Decision:** When the app starts, and whenever the page becomes visible again, the current list moves to today's date if its date is in the past and none of its items is checked (R17). Because the date is the list's id (D-06), moving means a new id: one transaction inserts today's list (keeping `createdAt`), moves every item to it and deletes the old list. "Started" isn't stored; it's derived from the items, so ticking and unticking makes the list movable again. On start the move runs before the router's first load, and an old-date URL is rewritten. When the page becomes visible again, an open old-date page navigates to the new URL with `replace`. There's no midnight timer and no message.
**Why:** The owner starts a list days before the trip, and the date that matters is the shopping day. A ticked item is the simplest sign that the trip happened. Checking when the page becomes visible covers the installed app, which phones usually resume from memory rather than restart. Keeping the date as the id keeps D-06's one-list-per-date rule and readable URLs, at the cost of an id that can change.
**Consequences:** A list's id is no longer permanent, so bookmarks and history entries to an unstarted list can point at an old date; the start-up rewrite and the visibility handler cover the app's own URLs. Lists get a separate id that never changes (D-33). A list that was bought from without ticking anything moves forward too, and the next week's items join it; the owner accepts that.
**Alternatives considered:** A separate, editable `date` field with a stable UUID id: no id changes, but a data migration, new routes and a broken D-06. A stored "started" flag set on the first tick: survives an untick, which the owner explicitly doesn't want. Checking only on a full start: misses the usual resume from memory on a phone. A real-time midnight timer: not needed.

### D-33 — Every list gets a `uid` that never changes (2026-12-07)

**Decision:** `ShoppingList` gets `uid: string` from `crypto.randomUUID()`, set on create. The move to today (D-32) keeps it. Lists saved before slice 13 get one on start, in one transaction. The field is additive, so `schemaVersion` stays 1. Export writes it. Import keeps a valid `uid` (a non-empty string, unique in the file) and generates one when a list has none, so older files still import. The date stays the list's `id` (D-06), which items, routes and URLs keep using; `uid` isn't used by the app yet.
**Why:** Slice 13 is the first change that lets a list's date, and so its id, change. A future sync (e.g. the Google Drive idea) needs to recognise the same list on two devices even when one of them has moved it to a later date. Adding the id now, while lists are few and the move is being written, is cheaper than a migration later, and every list gets one before any sync exists.
**Consequences:** One more field in storage and in the export file. A list's identity for sync is `uid`; its date `id` is just its current date. If a sync is built, items may need to reference the list's `uid` instead of its date. That's for that slice to decide.
**Alternatives considered:** Replacing the date id with a UUID: one id, but it changes routes, URLs and D-06's one-list-per-date guarantee. Waiting until a sync slice: a real migration later, and moved lists would already be unmatchable by then. Bumping `schemaVersion` to 2: honest about the change, but every earlier export file would be rejected on import (R16), for a field that can simply be backfilled.

### D-34 — Suggestions while adding: a custom combobox over all past items, one tap adds (2026-12-07)

**Decision:** The add-item input suggests names from every item on every list (R18), minus those already on the list being added to, by R10's rule (`isAlreadyOnList`). Matching is the trimmed query against the start of any word, after folding case and accents (NFD plus `ł → l`, `foldForSearch`). One suggestion per normalized name, with the newest casing, newest first, at most 5. The history is derived from the items collection with a live query (`useAllItems()`) and a pure `suggestItemNames` in `src/lib/suggestions.ts`; nothing new is stored. The UI is a small ARIA 1.2 combobox built into `AddItemForm`, and tapping an option adds it at once and keeps focus in the input. It works on every list, not only the current one.
**Why:** The owner retypes the same products every week (problem 3 in product.md), often on a phone in Polish, where typing accents is slow, so accent-insensitive matching matters. Word-start matching finds "Oat milk" from "milk" without the noise of mid-word matches. One tap that adds (like Copy, R9) is the fastest path, and keeping focus keeps the keyboard open for the next item. Deriving the history from items needs no migration and nothing new in the export file. Previous lists are editable like the current one (R5), so they get the same input.
**Consequences:** `AddItemForm` gains keyboard handling and ARIA state, and the press on an option must not blur the input. Every list view runs a live query over all items, which is fine for a personal list's few hundred items. A name can't be removed from the suggestions except by deleting or renaming its items. "Already on" uses R10's case-only rule, so "Zolty" is still suggested next to "Żółty". The suggestions card has no artboard yet.
**Alternatives considered:** A native `<datalist>`: almost no code, but the browser draws it, it ignores the theme and it behaves very differently on iOS and Android. Filling the input instead of adding: lets you tweak the name but costs a tap every time. Substring matching: noisier. Ranking by how often a name was bought: more useful later perhaps, but more logic than a first slice needs. A separate "known products" store: a new collection, export changes and a migration, for no gain yet.
