# MyShopMate

A minimal, offline-first grocery shopping list app for personal use, built mobile-first with React.

Write down what you need during the week, tick items off in the shop (even with no signal), and quickly re-add things you bought before.

## Status

Early stage: documentation and planning are done, implementation has not started. Work is tracked as GitHub Issues, one per "thin slice" from the [roadmap](docs/roadmap.md).

## Documentation

| Document | What's inside |
|---|---|
| [docs/product.md](docs/product.md) | The problem, requirements and exact behavior rules |
| [docs/architecture.md](docs/architecture.md) | Tech stack, data model, routes, folder layout, offline and deployment |
| [docs/design.md](docs/design.md) | Where the visual design lives (Claude Design canvas) and the design tokens |
| [docs/decisions.md](docs/decisions.md) | Decision log: what was decided and why |
| [docs/roadmap.md](docs/roadmap.md) | Thin slices (milestones) in delivery order |
| [AGENTS.md](AGENTS.md) | Working rules for coding agents (and humans) |

## Tech in one line

Vite + React + TypeScript, TanStack Router, TanStack DB (localStorage), vite-plugin-pwa, Vitest + React Testing Library, deployed to GitHub Pages.

## Getting started

_Available after roadmap slice 1 (project scaffold)._

```sh
npm install
npm run dev
```
