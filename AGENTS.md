# AGENTS.md

Instructions for coding agents (and humans) working in this repository.

## Project in brief

MyShopMate is a personal, offline-first, mobile-first grocery list app. It's frontend-only (React + TypeScript + Vite) with data in browser localStorage via TanStack DB, routing by TanStack Router, and offline support through a PWA service worker. It's deployed to GitHub Pages.

The owner is an experienced Angular + TypeScript developer **learning React**. Write idiomatic, modern React that teaches good patterns. Keep it simple: no overengineering.

## Read before you start

1. The GitHub Issue you are working on. It defines scope and acceptance criteria.
2. [docs/product.md](docs/product.md): behaviour rules (R*/N* ids). **The source of truth for how the app behaves.**
3. [docs/architecture.md](docs/architecture.md): stack, data model, routes, folder layout.
4. [docs/decisions.md](docs/decisions.md): why things are the way they are. Don't contradict a decision silently.
5. [docs/design.md](docs/design.md): where the visual designs live (Claude Design canvas), the design tokens, and how to read or contribute to the canvas. Read it before any UI work.

If the issue conflicts with the docs, or something is ambiguous, stop and ask in the issue/PR rather than guessing.

## Commands

> Node 22 (`.nvmrc`; `engines` requires `^22.22.2 || ^24.15.0 || >=26`, the range the dev tools support). If a script here differs from `package.json`, `package.json` wins; update this section.

```sh
npm ci              # install (use npm, not yarn/pnpm)
npx playwright install chromium  # once per machine: headless Chromium for *.browser.test.tsx
npm run dev         # dev server: http://localhost:5173/my-shop-mate/
npm run build       # production build (also type-checks)
npm run preview     # serve the production build (needed to test the PWA, see README)
npm run icons       # re-render the PWA icons in public/ from public/favicon.svg
npm run test        # Vitest, single run (happy-dom tests + browser layout tests)
npm run test:watch  # Vitest, watch mode
npm run lint        # ESLint
npm run typecheck   # tsc -b (type-check only, no output)
npm run format      # Prettier write (code, config and Markdown)
npm run format:check # Prettier check, as CI runs it
npm run check       # lint + typecheck + format:check + test; must pass before you open a PR
```

## Workflow

- In Claude Code, `/work-issue <number>` runs this whole workflow (see `.claude/skills/work-issue/SKILL.md`).
- New slices are added with `/new-slice <short brief>` (see `.claude/skills/new-slice/SKILL.md`): it settles open choices with the owner, creates the issue from the slice template and opens a docs PR (requirement, roadmap, decision).
- One issue → one branch → one PR. Branch name: `issue/<number>-<short-slug>`, e.g. `issue/3-new-list`.
- Keep the PR scoped to the issue. Note follow-up ideas in the PR description; don't implement them. Exception: small tooling or docs improvements found along the way (a script, a doc gap, a skill fix) go into the same PR and are listed in its summary, rather than a separate PR.
- Commit messages: [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`, `ci:`).
- The PR description must include `Closes #<issue>`, a summary, how you verified the change, and a short **"React notes"** section explaining any non-obvious React or TanStack pattern you used (for the owner's learning; skip if nothing notable).
- Never push to `main` directly and never merge PRs. The owner reviews and merges. A branch ruleset on `main` enforces this: every change, including docs, lands through a PR with a green `check` job.

### Follow-ups and later slices

The next agent reads its issue, including the comments, but not old PRs. So a follow-up written only in a PR description is lost.

- A follow-up that belongs to a later slice becomes a **comment on that slice's issue**, starting with `Follow-up from PR #<pr> (slice <n>):`. Issue comments override the issue body.
- If your change alters something a later issue's body assumes (behaviour, file names, a stopgap), comment on that issue saying what changed. Updating `docs/roadmap.md` alone isn't enough.
- A follow-up that belongs to no slice goes into the "Later (unscheduled)" list in `docs/roadmap.md`.
- The PR's Follow-ups section says where each one went.

## Code review

Every PR gets an AI review from a **fresh subagent** that didn't write the code, and then the owner's review. The owner's merge is the only approval.

```
/work-issue <n>  → implements; a fresh reviewer subagent reviews the branch; the author fixes what the docs settle;
                   opens the PR with inline comments only where the owner must decide; CI green
Owner:             replies to each decision comment, or resolves it to keep the PR as it is; adds own comments
/steward         → (same session) applies the answers, addresses CI failures, until the owner merges
```

- The reviewer is spawned with the Agent tool as a `general-purpose` agent, never a `fork`, so it has none of the author's context. It runs `/code-review high` on the branch and labels each finding **fix** (the docs, the issue or the conventions settle it, or it's a plain bug) or **decision** (the owner has to choose). Details are in `.claude/skills/work-issue/SKILL.md`, Phase 7.
- The PR description's **Review** section lists every finding and what happened to it. Only decision findings become PR comments.
- **Decision comments:** each says what the PR does now, the options and a recommendation. A reply means "do this". Resolving the thread without a reply means "keep it as it is now". The owner can also answer in a normal comment.
- A second opinion is still possible: `/code-review high <n> --comment` in a fresh session posts its findings as inline comments, handled like any review comment.
- Reviewers check against this file: behaviour must match `docs/product.md`, conventions must match the sections here, and acceptance criteria must match the issue.
- For high-risk slices, the owner may also run `/code-review ultra <n>` (deep cloud review): slice 1 (sets the patterns for everything) and slice 8 (import replaces all data). Slice 8 also gets `/security-review` (it parses an untrusted file).
- When addressing review comments, reply to each one: fixed (with the commit) or not changed (with the reason). Don't silently ignore a comment.
- After replying "fixed", resolve the review thread yourself, if the fix is clearly what the comment asked for. Leave the thread open for the owner when you're unsure, when you replied "not changed", when the reply asks the owner something or mentions them, or when the comment needs a decision from the owner.
- AI review findings are input, not orders. If a finding contradicts the docs or the issue scope, say so in the reply rather than "fixing" it.
- **Mark AI comments.** Agents post through the owner's GitHub account, so start every AI-written PR comment, review comment and reply with `🤖 AI review:` (reviewer) or `🤖 AI author:` (the implementing agent). Unmarked comments are the owner's, and they take priority.
- **Severity and rounds:**
  - Always fix "Important" findings, or explain in the reply why not.
  - Nits are optional. Fix them when cheap and in scope; otherwise reply "Not changed" with a short reason, or turn them into a follow-up.
  - At most **one** re-review per PR (a second reviewer subagent on the fix commits), and only if the first round had Important findings or the fixes were substantial. More rounds of nits aren't worth the churn.

## Definition of done

- [ ] All acceptance criteria in the issue are met.
- [ ] `npm run check` and `npm run build` pass.
- [ ] New logic has tests: unit tests for `src/lib`, RTL tests for user-visible behaviour.
- [ ] It works on a narrow mobile viewport (~375 px) with touch-sized targets, in both dark and light themes. Check it in a browser with the `run-app` skill (`.claude/skills/run-app/SKILL.md`).
- [ ] Docs are updated if behaviour, architecture or commands changed. A new or changed decision gets an entry in `docs/decisions.md`. Update the slice status in `docs/roadmap.md`.

## Code conventions

**Structure** (details in architecture.md)

- `src/routes/`: TanStack Router file routes. Keep them thin: read params, compose components. A route file exports only `Route`; its page component lives in `src/components/`. ESLint enforces both: `no-restricted-syntax` rejects any other export, and `react-refresh/only-export-components` flags components defined in a route file.
- `src/components/`: one component per folder or file: `Name.tsx`, `Name.module.css`, `Name.test.tsx`.
- `src/data/`: the **only** place that touches TanStack DB collections and storage. Exposes typed hooks and mutation functions. Tests are the one exception: test helpers (`src/test/`) and test assertions may import the collections to seed, reset and inspect data.
- `src/lib/`: pure TypeScript domain logic, with no React or storage imports, fully unit tested.
- Don't edit `src/routeTree.gen.ts` by hand (it's generated).

**React**

- Function components and hooks only. Named exports. Props typed with a `type XxxProps = {...}`.
- Derive values during render instead of syncing them with `useEffect`. Use effects only for real side effects outside React.
- Local UI state uses `useState`. Persisted data comes from `useLiveQuery` (via hooks in `src/data/`). The one exception is the theme preference, `useTheme()` in `src/data/theme.ts` (see D-17). No global state library.
- Don't add `useMemo`/`useCallback` by default; add them only with a reason.
- Use controlled form inputs, and submit with a `<form onSubmit>` so Enter works.

**TypeScript**

- Strict mode; no `any`, no non-null `!` unless justified with a comment.
- Prefer `type` over `interface`. Share domain types from `src/data/types.ts`.

**Styling and UI**

- CSS Modules + CSS variables from `src/styles/`. No UI or CSS libraries.
- Colours only via the theme tokens (`var(--color-…)` from `src/styles/tokens.css`), never hard-coded. Dark is the default theme. Check every UI change in both dark and light.
- Mobile-first, touch targets ≥ 44 px, no hover-only interactions, base font ≥ 16 px.
- Semantic, accessible HTML: real `<button>` and `<input type="checkbox">`, labels, `aria-label` on icon-only buttons.

**Tests**

- Vitest + React Testing Library + user-event. Query by role or label text, not by class or test id (unless there's no alternative).
- Tests run in happy-dom (D-29), which applies CSS and media queries but has no layout. They see a 375 px phone by default; a test of the desktop layout calls `setViewportWidth(1280)` (`src/test/viewport.ts`) before rendering. When a test must check real layout (sizes, positions, centring), name it `*.browser.test.tsx`: it runs in headless Chromium (Vitest browser mode, D-21). Keep these few; prefer happy-dom tests for behaviour.
- Test behaviour, not implementation details. Reset storage and collections between tests.
- Inject or mock the current date in tests that depend on "today".
- To control a `setTimeout` (e.g. a delay) in a happy-dom test, fake it only after the page has loaded, and stub `jest` with `vi.stubGlobal('jest', { advanceTimersByTime: (ms) => vi.advanceTimersByTime(ms) })`. Testing Library only advances fake timers through its internal `setTimeout(0)` when it sees Jest, so user-event actions hang otherwise. See `openShop` in `src/routes/lists_.$listId_.shop.test.tsx`.

**Dependencies**

- Don't add a runtime dependency unless the issue asks for it or you justify it in the PR. Prefer the existing stack (React, TanStack, the browser platform).
- Use the latest stable major versions. They're often newer than your training data, so check the installed package's README or types before using an API or config option from memory.

**Formatting**

- Prettier formats everything, Markdown included; `npm run check` fails on unformatted files. Run `npm run format` before committing.

## Domain rules agents commonly get wrong

- A list's id **is** its local date `YYYY-MM-DD` (not UTC). There is at most one list per date.
- The "current list" is derived (the newest id). It's never stored.
- New items go to the **top**: `addItem` gives them `sortKeyForTop`, and lists are shown in `sortItems` order (`sortKey`, falling back to newest first for items without one; D-25). Don't sort by `createdAt` directly.
- Duplicate check = `trim()` + case-insensitive, and checked items count. Display the name as typed (trimmed), never lower-cased.
- The copy button appears only on **previous** lists and is always visible (no hover).
