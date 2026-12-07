# MyShopMate

[![CI](https://github.com/starkpl/my-shop-mate/actions/workflows/ci.yml/badge.svg)](https://github.com/starkpl/my-shop-mate/actions/workflows/ci.yml)
[![Deploy](https://github.com/starkpl/my-shop-mate/actions/workflows/deploy.yml/badge.svg)](https://github.com/starkpl/my-shop-mate/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

A minimal, offline-first grocery list app, built mobile-first with React.

Write down what you need during the week, tick items off in the shop (even with no signal), and quickly re-add things you bought before.

**▶ Try it: [starkpl.github.io/my-shop-mate](https://starkpl.github.io/my-shop-mate/)**

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/list-light.png">
    <img src="docs/screenshots/list-dark.png" alt="The current list with some items ticked off" width="250">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/shop-light.png">
    <img src="docs/screenshots/shop-dark.png" alt="Shopping mode: ticked items move to the basket at the bottom" width="250">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/lists-light.png">
    <img src="docs/screenshots/lists-dark.png" alt="All lists, newest first, with the theme switch and export/import" width="250">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/desktop-light.png">
    <img src="docs/screenshots/desktop-dark.png" alt="Desktop layout: a sidebar with all lists next to the open list" width="760">
  </picture>
</p>

## Features

- **One list per shopping trip**, named by its date. The newest one is your current list.
- **Add, tick, rename and delete items.** New items go to the top. Drag to reorder, long-press to rename.
- **Copy items from previous lists** with one tap each, so the weekly staples are quick to re-add. Items already on the list aren't added twice.
- **Shopping mode:** a focused view with just your items and a progress bar. Ticked items drop into the basket at the bottom.
- **Works offline** and installs to your home screen as an app (PWA).
- **Dark and light themes** (dark by default).
- **Export and import** all your data as a JSON file, for backups or moving to another device.
- **Desktop layout** with a sidebar of all your lists.

## Install on your phone

Open [the app](https://starkpl.github.io/my-shop-mate/), then:

- **iPhone / iPad (Safari):** Share → **Add to Home Screen**.
- **Android (Chrome):** menu ⋮ → **Install app** (or **Add to Home screen**).

It then opens like a normal app and works without a connection.

## Your data

There's no account, no server and no tracking. Your lists are stored only in your browser (localStorage) on your device. Clearing the site's data or uninstalling the app deletes them, so use **Export** on the All lists screen to keep a backup file.

## How it's built

Vite + React + TypeScript, TanStack Router, TanStack DB (localStorage), vite-plugin-pwa, Vitest + React Testing Library, deployed to GitHub Pages. There's no backend and no UI library: CSS Modules and design tokens only.

The project is built with coding agents (Claude Code), driven by its docs. [docs/product.md](docs/product.md) holds the behaviour rules, and [docs/decisions.md](docs/decisions.md) records every decision and why it was made. Work is split into thin slices in the [roadmap](docs/roadmap.md), each a GitHub Issue. An agent implements a slice, a separate agent reviews the PR, and every change is merged by hand. [AGENTS.md](AGENTS.md) has the working rules.

| Document                                     | What's inside                                                              |
| -------------------------------------------- | -------------------------------------------------------------------------- |
| [docs/product.md](docs/product.md)           | The problem, requirements and exact behavior rules                         |
| [docs/architecture.md](docs/architecture.md) | Tech stack, data model, routes, folder layout, offline and deployment      |
| [docs/design.md](docs/design.md)             | Where the visual design lives (Claude Design canvas) and the design tokens |
| [docs/decisions.md](docs/decisions.md)       | Decision log: what was decided and why                                     |
| [docs/roadmap.md](docs/roadmap.md)           | Thin slices (milestones) in delivery order, and ideas for later            |
| [AGENTS.md](AGENTS.md)                       | Working rules for coding agents (and humans)                               |

## Development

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

## Contributing

This is a personal project. Bug reports and suggestions are welcome as [issues](https://github.com/starkpl/my-shop-mate/issues), but I'm not looking for feature pull requests.

## License

[MIT](LICENSE)
