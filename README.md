# MyShopMate

A minimal, offline-first grocery shopping list app for personal use, built mobile-first with React.

Write down what you need during the week, tick items off in the shop (even with no signal), and quickly re-add things you bought before.

## Status

In daily use: lists, items, copying from previous lists, shopping mode, and offline use as an installable app are done. The rest is in the roadmap. Work is tracked as GitHub Issues, one per "thin slice" from the [roadmap](docs/roadmap.md).

## Documentation

| Document                                     | What's inside                                                              |
| -------------------------------------------- | -------------------------------------------------------------------------- |
| [docs/product.md](docs/product.md)           | The problem, requirements and exact behavior rules                         |
| [docs/architecture.md](docs/architecture.md) | Tech stack, data model, routes, folder layout, offline and deployment      |
| [docs/design.md](docs/design.md)             | Where the visual design lives (Claude Design canvas) and the design tokens |
| [docs/decisions.md](docs/decisions.md)       | Decision log: what was decided and why                                     |
| [docs/roadmap.md](docs/roadmap.md)           | Thin slices (milestones) in delivery order                                 |
| [AGENTS.md](AGENTS.md)                       | Working rules for coding agents (and humans)                               |

## Tech in one line

Vite + React + TypeScript, TanStack Router, TanStack DB (localStorage), vite-plugin-pwa, Vitest + React Testing Library, deployed to GitHub Pages.

## Getting started

Requires Node 22 (see `.nvmrc`; `nvm use` picks it up) and npm.

```sh
npm ci          # install the exact versions from package-lock.json
npx playwright install chromium  # once: the browser for the layout tests
npm run dev     # open http://localhost:5173/my-shop-mate/
npm run check   # lint + typecheck + format:check + tests
npm run build   # production build in dist/
```

### Test the offline app (PWA)

The service worker exists only in the production build, so test offline behaviour with the preview server:

```sh
npm run build && npm run preview   # open http://localhost:4173/my-shop-mate/
```

Load the app once online, then in Chrome DevTools tick **Network → Offline** and reload: it still opens, with its data and fonts. **Application → Manifest** shows whether it's installable, and **Application → Service workers** lets you unregister it to start fresh. On a phone, test the deployed GitHub Pages site (service workers need HTTPS): add it to the home screen, turn on airplane mode and open it.

The full list of scripts is in [AGENTS.md](AGENTS.md#commands). Every push to `main` deploys to GitHub Pages (Settings → Pages → Source must be **GitHub Actions**).
