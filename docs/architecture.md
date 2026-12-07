# Architecture

A frontend-only single-page app. No backend, no accounts. All data lives in the browser. See [decisions.md](decisions.md) for why each choice was made.

## Tech stack

| Concern                | Choice                                                                    | Notes                               |
| ---------------------- | ------------------------------------------------------------------------- | ----------------------------------- |
| Language               | TypeScript (strict mode)                                                  |                                     |
| Build / dev server     | Vite                                                                      |                                     |
| UI                     | React 19                                                                  | Function components and hooks only  |
| Routing                | TanStack Router (file-based, via `@tanstack/router-plugin`)               | Hash history, see [Routes](#routes) |
| Data / persistence     | TanStack DB (`@tanstack/react-db`) with `localStorageCollectionOptions`   | Live queries via `useLiveQuery`     |
| Offline / PWA          | `vite-plugin-pwa` (Workbox service worker, precaching)                    |                                     |
| Drag to reorder        | `@dnd-kit/core` + `@dnd-kit/sortable` (+ `utilities`, `modifiers`)        | Normal list view only (R14, D-25)   |
| Styling                | Plain CSS + CSS Modules, CSS custom properties for theme                  | No UI framework                     |
| Unit / component tests | Vitest + React Testing Library + `@testing-library/user-event`, happy-dom | Layout tests: Vitest browser mode   |
| Lint / format          | ESLint (typescript-eslint, react-hooks plugin) + Prettier                 |                                     |
| CI / hosting           | GitHub Actions → GitHub Pages                                             |                                     |

**Deliberately not used:** Redux or Zustand (TanStack DB plus local component state is enough), TanStack Query (there is no server), UI component libraries, CSS-in-JS.

## Data model

```ts
/** One shopping trip. The id IS the local date, which enforces one list per date (R2). */
type ShoppingList = {
  id: string; // "YYYY-MM-DD", local time; can change (R17)
  uid: string; // crypto.randomUUID(); never changes, for a future sync (D-33)
  createdAt: string; // ISO timestamp
};

type Item = {
  id: string; // crypto.randomUUID()
  listId: string; // ShoppingList.id
  name: string; // trimmed, original casing kept for display
  checked: boolean;
  createdAt: string; // ISO timestamp
  sortKey?: number; // position in the list, lower first (R14); missing on items saved before slice 11
};
```

- Two TanStack DB collections: `lists` and `items`, each persisted with `localStorageCollectionOptions`.
- localStorage keys are prefixed `msm:` (e.g. `msm:lists`, `msm:items`). A `msm:schemaVersion` key (starting at `1`) leaves room for future migrations.
- The **current list** is not stored. It is derived as the list with the greatest `id`. Because ids are `YYYY-MM-DD`, string ordering equals date ordering.
- A list's id can change (R17, D-32): an unstarted current list (no checked item) dated before today moves to today's id on start and when the page becomes visible again. The move inserts the new list, re-points its items and deletes the old list in one transaction. It keeps the list's `uid`. The decision is the pure `listToMoveToToday` (`src/lib/lists.ts`); the write is `moveCurrentListToToday()` (`src/data/lists.ts`). On start, `main.tsx` awaits `prepareListsForStart(path)` (uid backfill, then the move) before it creates the router, and rewrites an old-date hash URL with `history.replaceState`; a storage error is logged and the app starts anyway. When the page becomes visible again, a `visibilitychange` listener in `RootLayout` runs the move and, if the old list or its shopping mode is open, navigates to the new URL with `replace` (`pathAfterListMove`). The list page and shopping mode also follow their list when it disappears because it moved (e.g. in another tab, which this tab's visibility check can't see): they redirect to the current list (`useListExists`).
- Each list also has a `uid` that never changes (D-33), so a future sync can match lists even when their dates differ. New lists get one on create, and lists saved before slice 13 get one on start (additive, so `schemaVersion` stays 1). Export and import carry it; a file without it still imports. Nothing else uses it yet: items, routes and URLs keep using the date id.
- Item order (R14, D-25): ascending by `sortKey`, falling back to `-Date.parse(createdAt)` for items without one. That fallback is exactly the old "newest first" order, so no migration is needed and `schemaVersion` stays 1. New and copied items get a key below the list's smallest (top, R6). A drag writes one item's key (the midpoint between its new neighbours), and the list is renumbered only if floating-point precision runs out. The ordering helpers are pure functions in `src/lib/items.ts`. In the normal list view, checked items keep their position (R7). Shopping mode (R11) shows the same order split into two groups, unticked then ticked, with a ~1 s delay before a freshly ticked item moves, animated with React's `<ViewTransition>` (View Transitions API; instant where unsupported or with reduced motion). That split is display-only (a pure function in `src/lib/items.ts` plus UI state in `ShoppingPage`). `orderForShopping(items, held)` partitions whatever order `useListItems` returns, so it follows any change to that order. `ShoppingPage` holds two UI-only sets: just-ticked items still shown on top (one shared 1 s timer, cleared on unmount) and just-unticked items held at the bottom for one render. The second exists because `useLiveQuery` is built on `useSyncExternalStore`, whose updates React always applies synchronously, even inside `startTransition`, so a data change alone never animates. The move back is a React state change instead (the hold released in a transition), which `<ViewTransition>` can animate.

### Export file

Export / import (R16, D-30) moves the data between browsers as one JSON file, `myshopmate-YYYY-MM-DD.json`:

```json
{
  "app": "myshopmate",
  "schemaVersion": 1,
  "exportedAt": "2026-12-05T10:00:00.000Z",
  "lists": [{ "id": "2026-12-04", "uid": "…", "createdAt": "2026-12-04T08:00:00.000Z" }],
  "items": [
    {
      "id": "…",
      "listId": "2026-12-04",
      "name": "Milk",
      "checked": false,
      "createdAt": "2026-12-04T09:00:00.000Z",
      "sortKey": -1
    }
  ]
}
```

- `lists` and `items` are the stored rows (see the data model above), lists newest first and items in list order. `sortKey` is written only where an item has one. The theme isn't included.
- `schemaVersion` follows `msm:schemaVersion`. A file with another version is refused; a later version would add a migration to `parseBackup`.
- Import validation (`parseBackup`): valid JSON, `app` is `"myshopmate"`, `schemaVersion` is `1`, `exportedAt` parses, `lists` and `items` are arrays. Every list id is a real `YYYY-MM-DD` date, with no list twice, and a parseable `createdAt`. A list's `uid` (D-33) is optional: if present it's a non-empty string, unique in the file; if missing, import generates one, so files from before slice 13 still import. Every item has a non-empty string `id` (unique), a `listId` that's one of the file's lists, a non-empty `name` (trimmed on import), a boolean `checked`, a parseable `createdAt` (the order falls back to it, D-25) and, if present, a finite number `sortKey`. Unknown fields are dropped. Files over 5 MB are refused before reading.
- The first problem found is shown to the user, and nothing changes. A valid file is imported only after confirmation, and then **replaces** all data (no merge).

## Domain logic

Pure functions live in `src/lib/` with no React or storage imports, and are unit tested:

- `todayListId(now?: Date): string`: local date as `YYYY-MM-DD`.
- `normalizeItemName(name: string): string`: `name.trim().toLowerCase()`; used for duplicate checks only, never for display.
- `isAlreadyOnList(name: string, items: Item[]): boolean`: duplicate rule R10.
- `getCurrentListId(lists: ShoppingList[]): string | undefined`.
- `summarizeLists(lists, items): ListSummary[]`: every list newest first, with its item and checked counts (history screen).
- `formatListMeta(itemCount, checkedCount): string`: e.g. `"6 items · 2 in the basket"`, `"4 items · all in the basket"`.
- `formatListDate(listId: string): string`: a list id as a heading, e.g. `"Fri 4 Dec"`.
- Item order (R14, D-25): `itemSortKey(item)` (`sortKey ?? -Date.parse(createdAt)`), `sortItems(items)` (ascending, `id` breaks ties), `sortKeyForTop(items)` (min − 1, or `-Date.now()` for an empty list) and `sortKeyForMove(orderedItems, fromIndex, toIndex)` (the midpoint between the new neighbours, first − 1 or last + 1 at the ends, or `'renumber'` when the midpoint can't be told apart from a neighbour). Near today's keys (about −1.7e12) doubles are 2^−12 apart. Items added since slice 11 are 1 apart (min − 1), so about 12 drops into the same gap trigger a renumber. Legacy items 1 s apart allow about 22.
- `orderForShopping(items, held)`: shopping mode's two groups (R11, D-24).
- Suggestions while adding (R18, D-34), in `src/lib/suggestions.ts`: `foldForSearch(text)` (lower-case, NFD with the combining marks removed, plus `ł → l`; for matching only) and `suggestItemNames(query, allItems, listItems, limit = 5)`: the names of `allItems` whose folded form has the trimmed, folded query at the start of a word (the start of the name, or after a character that isn't a letter or digit), minus names on `listItems` by `isAlreadyOnList`; one per `normalizeItemName`, in the casing of its newest `createdAt`, newest first. A blank query gives `[]`.
- Export / import (R16, D-30), in `src/lib/backup.ts`: `exportFileName(now)` (`myshopmate-YYYY-MM-DD.json`, local date), `serializeBackup(lists, items, now)` (the file's text; copies only the stored fields, since collection rows also carry TanStack DB's virtual `$…` fields), `parseBackup(text)` (`{ ok: true, backup }` or `{ ok: false, error }` with a message for the user; see [Export file](#export-file)), `isListId(value)` and `formatBackupCounts(lists, items)` (`"3 lists and 24 items"`).

Components never call `localStorage` directly. All reads go through live queries and all writes go through small mutation helpers or hooks in `src/data/`:

- `collections.ts`: the `listsCollection` and `itemsCollection` singletons, and `ensureSchemaVersion()`. Only other `src/data/` files import it.
- `lists.ts`: `ensureList(id)` waits for the lists collection to load, then creates the list if it's missing. `startTodayList()` is the "New list" action (R1, R2): it ensures today's list and returns its id. `loadCurrentListId()` and `listExists(id)` are for route `beforeLoad`/`loader` checks. `useCurrentListId()` and `useListSummaries()` are live queries (the current list's id; every list newest first with its item counts).
- `backup.ts` (R16, D-30): `createExportFile(now?)` waits for both collections, then returns the file name, its text and the counts. `replaceAllData(backup)` replaces every list and item in one transaction across both collections (`createTransaction`, whose `mutationFn` calls each collection's `utils.acceptMutations`, items first): delete everything, insert the file's rows. TanStack DB merges a delete and an insert of the same key into one update.
- `storage.ts`: `requestPersistentStorage()`, called once from `main.tsx` (N2, D-10). See [Offline and PWA](#offline-and-pwa).
- `staleChunkReload.ts`: `installStaleChunkReload()`, called once from `main.tsx`; reloads the page when a deploy has removed a route chunk the open page still needs (it keeps its retry guard in sessionStorage). See [Offline and PWA](#offline-and-pwa).
- `items.ts`: `useListItems(listId)` (a live query, sorted with `sortItems` in JS after the query; pass `undefined` to switch the query off and get `[]`), `useAllItems()` (R18: a live query over the whole items collection, unsorted; the history the add input suggests from), `addItem(listId, name)` (its `sortKey` puts it on top), `moveItem(listId, itemId, toIndex)` (R14: called once on drop; writes one item's `sortKey`, nothing for a drop in the same place, or renumbers the list `0, 1, 2…` in one transaction when `sortKeyForMove` says so), `toggleItem(id)`, `renameItem(id, name)` (R15: one update that writes only the trimmed `name`, so id, checked state and `sortKey` stay; no data model change), `deleteItem(id)`, and `copyItemToList(item, targetListId)` (R9, R10: adds an unchecked copy unless `isAlreadyOnList` says the name is already there; returns whether it added one).

## Routes

File-based routes with TanStack Router, using **hash history** (`/#/lists/2026-12-04`) so deep links work on GitHub Pages without server rewrites.

| Path                  | Purpose                                                                                                                                                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                   | Redirects to the current list; if there are no lists, shows the empty state with "New list".                                                                                                                                                            |
| `/lists`              | History: all lists, newest first; each links to its list. On a wide screen the sidebar already lists them, so the pane shows a short "Pick a list" message instead.                                                                                     |
| `/lists/$listId`      | One list: add, tick, delete items. When it's a previous list, each item also has a copy-to-current button. Unknown `$listId` shows a not-found message with a link home.                                                                                |
| `/lists/$listId/shop` | Shopping mode (R11, R12): tick-only view of one list, with no add/delete/copy. "Done" goes back to `/lists/$listId`. Only for the current list: a previous `$listId` redirects to `/lists/$listId`. Unknown `$listId` shows the same not-found message. |

The "New list" action (R1/R2) creates today's list if needed, then navigates to `/lists/<today>`. It's on the empty state, the All lists header, the current list's header and the desktop sidebar.

- `/lists` and `/lists/$listId` render inside a layout route, `src/routes/lists.tsx`, whose component `ListsLayout` renders the desktop sidebar (`Sidebar`) and an `<Outlet />` for the page (R13, D-22). The sidebar is hidden below 960 px (`@media (min-width: 60rem)` in `ListsLayout.module.css`); no JS reads the viewport. On a wide screen it's a grid: the 300 px sidebar, sticky in a grid cell as tall as the pane, at most as tall as the screen between the insets, with its own scrolling list, then the main pane, whose page is at most 640 px wide. The document scrolls the pane, so the sticky "Start shopping" bar still works. `RootLayout` widens from 480 px to 1080 px at the same breakpoint. Below it, the layout's wrappers only pass the full-height column on, so phone screens are unchanged.
- Wide-only and phone-only parts are plain CSS too: `ListPage` hides its "All lists" link, and `HistoryPage` hides its header, cards, Appearance switch and Data section and shows "Pick a list" instead (its phone wrapper is `display: contents`).
- `ListLinks` (`src/components/ListLinks/`) is the list-of-lists markup, shared by `HistoryPage` (`variant="cards"`) and `Sidebar` (`variant="compact"`); each caller passes `useListSummaries()`. The selected list needs no prop: TanStack's `<Link>` sets `aria-current="page"` on the link to the open page, and the compact CSS styles that attribute.
- Shopping mode's file is `lists_.$listId_.shop.tsx`: the `lists_` keeps it out of the lists layout, so it never gets the sidebar.

- `/` decides in `beforeLoad`: with lists, it throws `redirect` (with `replace`) to the current list; otherwise its component, the empty state, renders.
- `/lists/$listId` checks in its `loader` that the list exists and throws `notFound({ routeId: rootRouteId })` if not, so the root's not-found screen replaces the whole lists layout (no sidebar beside it). The page reads the data itself with live queries; the loader doesn't pass data down.
- Reorder (R14): `ListView` wraps the rows in dnd-kit's `DndContext` (a pointer sensor that starts after 4 px of movement, a keyboard sensor, movement restricted to the vertical axis and the list card, item-name announcements) and a `SortableContext`. Each row is a `SortableItemRow`, which calls `useSortable` and renders the plain `ItemRow` with a `handle` button, a `ref`, a transform `style` and `isDragging`. Only the handle gets dnd-kit's listeners and `touch-action: none`. `ItemRow` itself knows nothing about dnd-kit.
- Edit an item (R15, D-27): `ItemRow` holds the edit state itself (a `draft` in `useState`, `null` while not editing, plus refs for "still editing" and "started with the keyboard"); there's no global state. A long press on the row's label comes from `useLongPress` (`src/components/ItemRow/useLongPress.ts`, next to its only user): a 500 ms timer started on `pointerdown` and cancelled by `pointerup`, `pointercancel` or more than 10 px of movement. It returns the handlers to spread on the label and `swallowClick()`, which drops the click the browser fires after a long press. F2 on the checkbox does the same. While editing, the label stays mounted with only the checkbox, the name becomes a `<form>` with a controlled input, and Copy, the handle and delete aren't rendered. Saving goes through `editedName(oldName, input)` in `src/lib/items.ts` (trimmed; `undefined` for empty or unchanged, so nothing is written) and `renameItem`. After a touch long press, the input is focused on the finger's `pointerup` (a `document` listener, since the release can land anywhere), not when the timer fires, because iOS opens the keyboard only for focus inside a user gesture. Focus goes back to the checkbox only when an F2 edit ends with Enter or Escape; a blur leaves focus where the user moved it. `ListView` renders one visually hidden hint that every checkbox points at with `aria-describedby`. `ShoppingItemRow` has no editing.
- Suggestions while adding (R18, D-34): `ListView` calls `useAllItems()` and passes `suggestFor={(query) => suggestItemNames(query, allItems, items)}` to `AddItemForm`. Without `suggestFor` the form is a plain input. With it, the input is an ARIA 1.2 combobox (`aria-autocomplete="list"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`) over a `<ul role="listbox">` that's always rendered (hidden when closed), so `aria-controls` always points at a real element; option ids are the listbox's `useId` plus the index. The suggestions are derived during render from the text; the only extra state is `isOpen` (closed by Escape, blur and an add; opened by typing) and `activeIndex` (arrow keys, reset by typing). Options cancel `mousedown`, so pressing one doesn't blur the input (which would close a phone's keyboard), and add on `click` through the same `onAdd` as the form.
- `/lists/$listId/shop` checks in its `loader` too: `notFound()` for an unknown id, then `redirect` (with `replace`) to `/lists/$listId` when the list isn't the current one. Its page, `ShoppingPage`, uses the same `useListItems` and `toggleItem` as the list view, with its own row component, `ShoppingItemRow` (the same size as the normal row), which has no delete or copy button.
- Export / import (R16, D-30): `DataSection` is rendered in `HistoryPage` (phone) and `Sidebar` (wide), so exactly one is visible. Export builds the file with `createExportFile()` and downloads it through a temporary `<a download>` pointing at a Blob URL. Import is a hidden `<input type="file">` opened by the button. A valid file is held in `useState` and shown in a native `<dialog>`; an effect calls `showModal()` / `close()` to keep the dialog in step with that state, and the dialog's `close` event (Cancel, Escape) clears it. The dialog is rendered with `createPortal` into `<body>`: one of the two Data sections always sits in a `display: none` wrapper, and an open modal dialog there would vanish on a resize or rotation across 960 px while leaving the page inert. Replace calls `replaceAllData`, then navigates to `/lists`, because the open list may not exist any more. While it writes, both dialog buttons are disabled and Escape is ignored, so Cancel never seems to stop an import that's already running.
- The root route has a `notFoundComponent` (any unknown URL) and an `errorComponent` (a route threw, e.g. storage is full or blocked).

## Folder layout

```
src/
  main.tsx              # app entry: start-up data work (R17), router, global CSS
  router.ts             # createAppRouter(history = hash history); tests pass a memory history
  routeTree.gen.ts      # generated by the router plugin; do not edit, commit it
  routes/               # TanStack Router file routes (thin: export only `Route`, page components come from components/)
    __root.tsx
    index.tsx
    lists.tsx                 # layout route: desktop sidebar + <Outlet /> for the two below
    lists.index.tsx
    lists.$listId.tsx
    lists_.$listId_.shop.tsx  # trailing `_` = not nested inside that segment's layout (lists, list)
  components/           # presentational + feature components, each with Name.tsx, Name.module.css, Name.test.tsx
  data/                 # TanStack DB collections, types, query/mutation hooks
  lib/                  # pure domain logic + unit tests
  styles/               # global CSS, CSS variables (theme)
  test/                 # test setup and helpers: renderRoute(path), resetData() (runs before every test), seedLists(), setViewportWidth()
public/                 # favicon.svg (the icon source) and the PNG icons rendered from it
scripts/                # generate-icons.mjs (`npm run icons`)
```

Tests sit next to the code they test (`*.test.ts` / `*.test.tsx`). Vitest has two projects: `unit` (happy-dom, almost every test; it applies CSS and media queries but has no layout, and shows a 375 px window unless a test calls `setViewportWidth()` from `src/test/viewport.ts`, D-29) and `browser` (`*.browser.test.tsx`, headless Chromium through `@vitest/browser-playwright`, for the few tests that need real CSS layout; `src/test/browserSetup.ts` loads the global styles). Vitest runs with `TZ=Europe/Warsaw` (set in `vite.config.ts`; the browser project sets the same zone in Playwright's `timezoneId`), a zone ahead of UTC, so a test catches code that uses the UTC date where it should use the local one, even on CI, whose machines run in UTC.

## Offline and PWA

- `vite-plugin-pwa` (configured in `vite.config.ts`) generates a Workbox service worker on `npm run build`. It precaches the whole app shell, so the app starts with no network (N1): HTML, JS, CSS, the icons, and only the latin and latin-ext `.woff2` font files (the other subsets and the `.woff` fallbacks are never loaded by English or Polish text). Hash routing means every deep link is the same `index.html`, so links like `/#/lists/2026-12-04` work offline too. The dev server has no service worker.
- `registerType: 'autoUpdate'`: after a deploy, the next visit installs the new service worker, which takes control straight away and deletes the old version's precached files. There's no "update available" prompt (D-23). The open page keeps running the old version until it's next opened or reloaded. If it meanwhile lazy-loads a route chunk the new worker has deleted, Vite fires `vite:preloadError`, and `installStaleChunkReload()` (`src/data/staleChunkReload.ts`, called from `main.tsx`) reloads the page into the new version, at most once per 10 seconds so a broken deploy can't loop.
- **Precache size limit:** Workbox leaves out any file over 2 MiB (`maximumFileSizeToCacheInBytes`) with only a build warning, and the app then won't start offline. The main chunk is about 0.5 MB. If the PWA step of `npm run build` warns about a skipped file, split the chunk rather than raising the limit.
- The web app manifest (`manifest.webmanifest`) makes it installable (N2): name "MyShopMate", `display: standalone`, `theme_color` and `background_color` = the dark `--color-bg`, icons at 192, 512 and maskable 512 px. Its `scope` and `start_url` come from Vite's `base`, `/my-shop-mate/`. `index.html` links the SVG favicon and a 180 px `apple-touch-icon`.
- **Icons:** `public/favicon.svg` is the source. `npm run icons` (`scripts/generate-icons.mjs`) renders the PNGs from it with the Playwright Chromium the layout tests already use. Re-run it after changing the SVG and commit the PNGs. The check mark stays inside the central 80 % circle, so the same drawing works as a maskable icon.
- **Safe areas:** `viewport-fit=cover` lets the installed app draw under the notch, status bar and home indicator. The body is padded with `env(safe-area-inset-*)`. Full height comes from the window, not from viewport units: `html` is `height: 100%`, the body is at least that tall (padding included) and a flex column, and `#root`, `RootLayout` and the full-height pages grow to fill it (D-31). Only the sticky desktop sidebar uses `100dvh` minus the insets, as a `max-height` inside a cell the pane sizes, so it never makes the page taller. `renderRoute()` renders into a `#root` as well, so browser tests see the same column. The sticky "Start shopping" bar reaches the screen's bottom edge, with its button above the home indicator.
- On start the app calls `requestPersistentStorage()` (`src/data/storage.ts`). It asks the browser, via `navigator.storage.persist()`, not to evict data, unless storage is already persistent. The answer is ignored. This matters on iOS Safari, which can clear storage for sites that haven't been visited for a while. Installing to the home screen also helps.
- **Testing it locally:** `npm run build && npm run preview`, then open `http://localhost:4173/my-shop-mate/`. Load it once online, then tick "Offline" in DevTools → Network (or Application → Service workers) and reload. DevTools → Application → Manifest shows the installability.

## Theming

- All colours are CSS custom properties defined in `src/styles/tokens.css`, two sets: `:root, [data-theme="dark"] { … }` (dark, the default) and `[data-theme="light"] { … }`. Token names and values are in [design.md](design.md#design-tokens). Components use only `var(--color-…)`, never hard-coded colours, so a component never needs to know which theme is active. Shared helper classes (for now only `visuallyHidden`) live in `src/styles/utilities.module.css`; a component's module pulls one in with `composes`.
- The active theme is the `data-theme` attribute on `<html>`, plus `color-scheme: dark | light` so native controls (checkboxes, scrollbars, inputs) match.
- The choice is stored in a plain localStorage key, `msm:theme` (`"dark"` | `"light"`; missing = dark).
- **No flash on start:** a tiny inline `<script>` in `index.html` reads the key and sets `data-theme`, `color-scheme` and `<meta name="theme-color">` before the first paint, before React loads. It mirrors `readStoredTheme()` and `applyTheme()` in `src/data/theme.ts`; keep the two in step. Without the script, `:root` in `tokens.css` still gives dark.
- `src/data/theme.ts` is the only code that touches that key (the inline script aside). It exports `useTheme()` (built on `useSyncExternalStore`, so every component sees the same value; it also follows a change made in another tab: a module-level `storage` listener applies it on every screen) and `setTheme(theme)`, which writes the key, updates `data-theme` and `color-scheme`, and sets `<meta name="theme-color">` to the theme's `--color-bg`. If storage is blocked, `setTheme` changes nothing, so the page never disagrees with `useTheme()`.
- `<meta name="theme-color">` can't use CSS variables, so `themeColors` in `theme.ts` and the inline script hold copies of both themes' `--color-bg`; `src/styles/tokens.test.ts` checks them against `tokens.css`.
- The Appearance switch (`src/components/AppearanceSwitch/`) sits at the bottom of the All lists screen on a phone, and at the bottom of the sidebar on a wide screen. The Data section (`src/components/DataSection/`, R16) follows it in both places.
- The manifest's `theme_color` / `background_color` use the dark values.

## Deployment

- `.github/workflows/deploy.yml`, on push to `main`: `npm ci` → `npm run check` (lint, typecheck, format:check, test) → `npm run build` → deploy `dist/` with `actions/upload-pages-artifact` + `actions/deploy-pages`. GitHub Pages' source must be set to **GitHub Actions**.
- `.github/workflows/ci.yml`, on pull requests and pushes to `main`: the same checks and build, without deploying.
- Vite `base` is `/my-shop-mate/` (the repository name) for GitHub Pages.

## UI guidelines

- Mobile-first: design for ~360–430 px wide first.
- Desktop layout (R13, D-22): from 960 px (`@media (min-width: 60rem)`), a centred container of max 1080 px with a ~300 px sidebar of lists next to the main pane (content max ~640 px). A layout route around `/lists` and `/lists/$listId` renders the sidebar; CSS alone decides whether it's visible, with no JS viewport detection. Shopping mode (a 640 px column), the empty state and error/not-found pages stay a centred single column. Built in slice 9; see [Routes](#routes). Hover styles are an extra cue only.
- Minimal: the list fills the screen; the add-item input is always easy to reach.
- Touch targets at least 44×44 px; no hover-only interactions.
- Fonts: Inter (body) and Space Grotesk (headings), self-hosted in the build via `@fontsource` (no font CDN) so they work offline. `src/styles/global.css` imports the per-weight files, whose `unicode-range` makes the browser download only the subsets the text needs (latin, plus latin-ext for Polish). The build also contains the other subsets and `.woff` fallbacks; the PWA precache includes only the latin and latin-ext `.woff2` files (see [Offline and PWA](#offline-and-pwa)). Base font size ≥ 16 px (this also stops iOS zooming into inputs).
- Dark theme by default, light theme on request (N5). See [Theming](#theming).
- Accessible: semantic HTML (`<ul>`, `<button>`, `<label>`, real checkboxes), visible focus, and buttons with icons only must have `aria-label`.
- A button that's inactive but still tells the user something (e.g. "On list") uses `aria-disabled="true"` and ignores clicks, rather than `disabled`, so it stays in the Tab order and screen readers still announce it.
