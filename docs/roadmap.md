# Roadmap

The app is built in **thin slices**. Each slice is a small, end-to-end, usable increment and maps to one GitHub Issue (or a few, if it turns out large). Slices are delivered in order; each one assumes the previous ones are merged.

Requirement ids (R*, N*) refer to [product.md](product.md).

| #                                                       | Slice                                                | Covers                  | Status      |
| ------------------------------------------------------- | ---------------------------------------------------- | ----------------------- | ----------- |
| [1](https://github.com/starkpl/my-shop-mate/issues/1)   | Project scaffold, CI and deploy                      | —                       | Done        |
| [2](https://github.com/starkpl/my-shop-mate/issues/2)   | A single list: add, tick, delete (persisted)         | R3 (partly), R6, R7, R8 | Done        |
| [3](https://github.com/starkpl/my-shop-mate/issues/3)   | Multiple lists and navigation                        | R1, R2, R3, R4, R5      | Done        |
| [4](https://github.com/starkpl/my-shop-mate/issues/4)   | Copy item from a previous list                       | R9, R10                 | Done        |
| [5](https://github.com/starkpl/my-shop-mate/issues/5)   | Shopping mode                                        | R11, R12                | Done        |
| [6](https://github.com/starkpl/my-shop-mate/issues/6)   | Light/dark theme switch                              | N5                      | Done        |
| [7](https://github.com/starkpl/my-shop-mate/issues/7)   | Offline and installable (PWA)                        | N1, N2                  | Done        |
| [8](https://github.com/starkpl/my-shop-mate/issues/8)   | Export / import JSON file                            | R16                     | Done        |
| [9](https://github.com/starkpl/my-shop-mate/issues/14)  | Better desktop experience (sidebar with lists)       | R13                     | Done        |
| [10](https://github.com/starkpl/my-shop-mate/issues/18) | Ticked items move to the bottom in shopping mode     | R11                     | Done        |
| [11](https://github.com/starkpl/my-shop-mate/issues/20) | Reorder items by dragging (normal view)              | R14                     | Done        |
| [12](https://github.com/starkpl/my-shop-mate/issues/24) | Edit an item's name (long press, normal view)        | R15                     | Done        |
| [13](https://github.com/starkpl/my-shop-mate/issues/33) | An unstarted current list moves to today's date      | R17, D-33               | Done        |
| [14](https://github.com/starkpl/my-shop-mate/issues/38) | Autocomplete from previous lists when adding an item | R18, D-34               | Not started |

---

## 1. Project scaffold, CI and deploy

Set up the empty app with all tooling, so later slices only add features.

- Vite + React + TypeScript (strict), following the folder layout in [architecture.md](architecture.md).
- TanStack Router with the file-based plugin and hash history; a root route and a placeholder home page.
- `src/styles/tokens.css` with **both** theme token sets from [design.md](design.md#design-tokens), and `<html data-theme="dark">` hard-coded for now. From here on every component uses only the CSS variables. Fonts are self-hosted so they work offline.
- ESLint, Prettier, Vitest + RTL (jsdom) with one example test.
- npm scripts: `dev`, `build`, `preview`, `test`, `test:watch`, `lint`, `typecheck`, `format`, `check` (runs lint + typecheck + test).
- GitHub Actions: checks on PRs; checks + build + deploy to GitHub Pages on `main`.
- Update README "Getting started" and the AGENTS.md commands if anything differs.

**Done when:** the placeholder page is live on GitHub Pages and CI is green.

## 2. A single list: add, tick, delete

- TanStack DB collections for `lists` and `items` (localStorage), types from the data model.
- `src/lib` domain functions with unit tests (`todayListId`, `normalizeItemName`, …).
- Opening the app shows the current (newest) list. Only when there are no lists at all does it create today's list (there's no empty state or "New list" yet), so a list started days ago stays current (R3).
- Add item (top of list, trimmed, empty ignored), toggle checked, delete.
- Data survives a page reload.

**Done when:** I can use it as a basic shopping list on my phone.

## 3. Multiple lists and navigation

- Routes `/`, `/lists`, `/lists/$listId` as in architecture.md. `/` goes to the current (newest) list or shows the empty state.
- "New list" action with the one-list-per-date rule (navigates if today's list exists).
- History view (newest first), easy navigation between current and previous lists; previous lists are fully editable.
- Not-found state for unknown list ids.
- The app no longer auto-creates today's list when there are no lists (that was slice 2's stopgap); it shows the empty state, and creating is explicit via "New list".

**Done when:** I can start a new trip's list and browse/edit old ones.

## 4. Copy item from a previous list

- On a previous list, each item shows a visible copy button.
- Copy adds an unchecked item to the current list, unless a matching name is already there (trim + case-insensitive). In that case it's a no-op, and the button shows an "already on current list" state.
- No copy button on the current list itself.

**Done when:** re-adding an old item takes one tap and never creates duplicates.

## 5. Shopping mode

- Route `/lists/$listId/shop` as in architecture.md, reached from a "Start shopping" button on the **current** list's view, and left with "Done".
- Current list only: no button on previous lists, and `/lists/<previous id>/shop` redirects to that list's normal view.
- Shows the date, a progress line/bar ("X of Y in the basket") and the items (rows the same size as the normal view since D-26). Tapping toggles checked. No add, delete or copy controls.
- A message when every item is checked.
- Follows the "Shopping mode" screen in the [design canvas](design.md).

**Done when:** in the shop I see only my items and can tick them without hitting delete by accident.

## 6. Light/dark theme switch

- The "Appearance" Dark / Light switch on the All lists screen, as in the design canvas (two buttons with `aria-pressed`).
- `src/data/theme.ts`: `useTheme()` via `useSyncExternalStore` and `setTheme()`, storing `msm:theme` in localStorage. Missing or invalid = dark.
- Inline script in `index.html` applies the stored theme before first paint (no flash). `<meta name="theme-color">` follows the theme.
- Tests: default is dark; switching updates `data-theme` and persists across a reload.

**Done when:** I can switch to light and back, the choice survives a reload, and dark is what a fresh install shows.

## 7. Offline and installable (PWA)

- `vite-plugin-pwa`: precached app shell, auto-update, web app manifest, icons.
- `navigator.storage.persist()` on start.
- Manual check on a phone: install to home screen, enable airplane mode, open the app, and everything works.

**Done when:** the app opens and works in the shop with no signal.

## 8. Export / import JSON file

- Export all lists and items to a downloadable `.json` file (including `schemaVersion`).
- Import a file: validate it, then replace all local data (with a confirmation prompt).

**Done when:** I can move my data to another browser.

## 9. Better desktop experience

Issue [#14](https://github.com/starkpl/my-shop-mate/issues/14). It can be done any time after slice 6 (the Appearance switch moves into the sidebar).

- From 960 px: a centred container (max 1080 px), with a sidebar of all lists (New list, newest first, item counts, the selected list highlighted, Appearance at the bottom) next to the selected list.
- A layout route around `/lists` and `/lists/$listId`; URLs unchanged. Visibility is pure CSS.
- Shopping mode, the empty state and error pages stay a single centred column without the sidebar. Mobile is unchanged.
- There's no desktop artboard: build from the tokens and existing components, and list the visual choices for a later canvas artboard.
- As built: the unit tests moved from jsdom to happy-dom so they can test both widths (D-29), and the shopping route file became `lists_.$listId_.shop.tsx` to stay outside the lists layout.

**Done when:** on my laptop I can click between lists in the sidebar and the app doesn't sprawl across the screen.

## 10. Ticked items move to the bottom in shopping mode

Issue [#18](https://github.com/starkpl/my-shop-mate/issues/18). Independent of the open slices; it can run any time.

- Shopping mode only: unticked items first, ticked items below an "In the basket · N" label, each group in the list's order.
- A ticked item slides down (about 250 ms animation, React `<ViewTransition>`, instant with reduced motion) after 1 s; one shared timer, so several quick ticks move together. Unticking from the bottom moves back at once.
- Display-only: no data model change; the normal view is unchanged (R7).

**Done when:** in the shop, what I still need is always at the top, and a mis-tap doesn't make an item vanish before I notice.

## 11. Reorder items by dragging (normal view)

Issue [#20](https://github.com/starkpl/my-shop-mate/issues/20). Runs after slice 10 (#18), which also changes how item order is shown.

- A drag handle on every row in the normal view (current and previous lists), with touch, mouse and keyboard support, via `@dnd-kit/core` + `@dnd-kit/sortable`.
- An optional `sortKey` per item, with a fallback to the old newest-first order: no migration. New and copied items still go to the top.
- Shopping mode shows the custom order, without handles.

**Done when:** I can put my list in the order I walk through the shop, and it stays that way.

## 12. Edit an item's name (long press, normal view)

Issue [#24](https://github.com/starkpl/my-shop-mate/issues/24). Independent of the open slices; it can run any time.

- A 500 ms long press on an item's label (cancelled by moving 10 px, so scrolling never edits) opens the name in an input in place; the following click doesn't tick. F2 on the focused checkbox does the same for keyboard users.
- Enter or blur saves (trimmed; empty or unchanged writes nothing), Escape cancels. Copy, handle and delete are hidden while editing.
- `renameItem` in `src/data/items.ts`; no data model change. Position and checked state are kept. Shopping mode is unchanged.

**Done when:** I can fix a typo on any list without deleting the item and losing its place.

## 13. An unstarted current list moves to today's date

Issue [#33](https://github.com/starkpl/my-shop-mate/issues/33). Independent; it can run any time.

- On start and when the app comes back to the front: if the current list is dated before today and has no ticked item, it moves to today (a new id, D-06), in one transaction across lists and items.
- Old-date URLs (the list and its shopping mode) lead to the moved list. Silent: no message, no timer.
- Pure decision helpers in `src/lib/lists.ts`; `moveCurrentListToToday()` in `src/data/lists.ts`.
- A stable `uid` per list (D-33), because this is the first slice where a list's date id can change: set on create, kept by the move, backfilled on start, carried by export / import. `schemaVersion` stays 1.

**Done when:** a list I started days ago and haven't shopped from yet shows today's date when I open the app.

## 14. Autocomplete from previous lists when adding an item

Issue [#38](https://github.com/starkpl/my-shop-mate/issues/38). Independent; it can run any time.

- The add-item input of every list suggests up to 5 names from all lists that aren't on this list yet (R10's rule), matching the start of any word, case- and accent-insensitive, newest first.
- One tap adds the suggestion at the top and keeps the keyboard open; Enter still adds what was typed. A custom ARIA combobox in `AddItemForm`, not `<datalist>` (D-34).
- The history is derived from existing items (`useAllItems()` + a pure `suggestItemNames` in `src/lib/suggestions.ts`): no data model change.
- No artboard: built from the tokens, the visual choices listed in design.md.

**Done when:** typing "ml" and tapping "Mleko" puts it on my list without retyping it every week.

## Later (unscheduled)

Google Drive export/import (one-way), read-only previous lists, deleting lists, duplicate hint while typing. See [product.md](product.md#future-ideas-not-in-scope-now).

Technical follow-ups:

- **Dependency updates:** Dependabot (or Renovate) for npm and GitHub Actions. From PR #9.
- **Suggestions artboard:** slice 14's suggestions card under the add input isn't on the canvas. Add one from what was built (design.md, "Suggestions"). From slice 14.
- **Desktop artboard:** slice 9's desktop layout (sidebar, "Pick a list" pane, 640 px shopping column) has no canvas artboard. Add one from what was built; the visual choices are listed in the slice 9 PR and in design.md. From slice 9.
- **`aria-current` on "All lists":** TanStack's `<Link>` matches by prefix, so on `/lists/<id>` the list header's "All lists" link (`/lists`) also gets `aria-current="page"`. Pass `activeOptions={{ exact: true }}`. From PR #29.
- **Data section design:** slice 8's Data section (Export / Import, the result line) and the import confirmation dialog aren't on the canvas. Add them from what was built (design.md, "Data section"). From PR (slice 8).
- **Export on the installed iOS app:** export downloads through `<a download>` and a Blob URL. If that doesn't save a file in the home-screen app on iOS, use the Web Share API with a file (`navigator.share({ files })`) where it's available. From slice 8.
- **Error screen design:** the root `errorComponent` (storage full or blocked) has no design on the canvas yet; it reuses the empty-state layout. From slice 3.
- **Failed storage writes:** a failed localStorage write currently rolls back silently. Slice 3's "New list" button has the same gap: a failed create is an unhandled rejection in its click handler, which the root error screen doesn't catch. Show an error message, which needs a small design. From PR #10.
- **Today older than the newest list:** "New list" always creates today's local date. If a list has a later date (the phone's clock was wrong, or after travelling west across time zones), the new list isn't the current one, so it opens as "Previous list". Decide whether R2 should say something about this. From slice 3.
- **Back after Done re-enters shopping mode:** "Done" (and "Finish shopping") push a new history entry, so the history is list → shop → list and Back opens shopping mode again. Going `history.back()` when the previous entry is the list would avoid it. From PR #13.
- **Same-millisecond items:** two items with the same `createdAt` have no defined order. This can't happen by typing; revisit if imports or bulk copy ever create items in a batch. From PR #10.
