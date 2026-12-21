<p align="center">
  <img src="apps/coinjar-web/public/logo.jpeg" alt="CoinJar logo" width="200" />
</p>

# CoinJar

[![CI](https://github.com/grzeg/coinjar/actions/workflows/ci.yml/badge.svg)](https://github.com/grzeg/coinjar/actions/workflows/ci.yml)

A personal home-finance toolbox, built as an Nx monorepo where each business area is a separate module. The first module is a **household budget** that replaces a budget spreadsheet: income and expenses by category, a monthly plan compared with actuals, and monthly and yearly summaries. It is a **personal project in progress**: the foundations (Nx workspace with enforced module boundaries, domain model, money and date utilities, monthly summary logic, CI) are in place, and the feature views are still placeholders. The UI is in Polish. The app is meant to run locally, with data stored on the user's own machine.

## Modules

Work goes one module at a time. **Module 1, household budget (`scope:budget`):** in progress, see Status below. **Next modules:** not started and not yet specified. Each one will get its own `scope:*` tag and talk to the others only through public APIs. Ideas under consideration, with no commitment: a helper for preparing a monthly VAT declaration (JPK). Nothing beyond the budget is implemented today.

## Status

- **Done:** Nx workspace (pnpm, Vite, strict TypeScript, React Compiler), module boundaries enforced by ESLint, Zod domain schemas, money (integer grosze) and date utilities, pure monthly summary calculation checked against a reference fixture, routing shell with all seven routes, env validation, CI and Vercel deployment config.
- **Next:** design system and Storybook, mock API (MSW) with TanStack Query, categories, transactions, plan and dashboard, daily grid, yearly summary, E2E scenarios, monitoring.
- **Placeholder today:** every feature page (dashboard, transactions, grid, plan, yearly, categories) renders only a title and a "coming here" note.

## Stack

In use today: React 19 with React Compiler, TypeScript (`strict`, `noUncheckedIndexedAccess`), Nx, Vite, MUI with Emotion, React Router, Zod, Vitest, Playwright, ESLint (flat config), Prettier, Husky with lint-staged, Commitizen and commitlint. Planned: TanStack Query, Zustand, React Hook Form, MSW, Storybook, Azure Application Insights.

## Decisions

**Modular monolith with enforced boundaries**

One deployable app, many Nx libraries. Every library has a `scope:*` and a `type:*` tag, and `@nx/enforce-module-boundaries` fails lint on a forbidden import: a feature never imports another feature, UI stays independent of the domain, and code is reached only through a library's `index.ts`. The rules live in `eslint.config.mjs`.

**Money as integer grosze**

Amounts are stored as integers in grosze, never as floating-point złoty. Conversion and formatting go only through `libs/shared/util` (`toGrosze`, `fromGrosze`, `formatPLN`), and `toGrosze` parses user input with either a comma or a dot.

**Summary logic as pure functions**

`computeMonthlySummary` in `libs/shared/domain` is a pure function with no UI or network dependency. It is tested against a fixed reference month (September 2026), so the dashboard will only have to display its result.

**Types from schemas**

Domain types come from Zod schemas through `z.infer`, with no duplicated hand-written interfaces. Environment variables are validated by a Zod schema at startup, so a misconfigured deployment fails loudly.

**No flash on redirect**

`/` redirects to the current month from a route loader, so the redirect happens before rendering instead of flashing an empty page.

**CI and deployment**

GitHub Actions runs the format check and `nx affected` for lint, typecheck, test and build, validates the PR title and commit messages as Conventional Commits, and runs the Playwright suite. Vercel builds from the same repo, skips deployments that do not affect the app (`nx-ignore`) and rewrites deep links to `index.html`.

## Getting started

Requires Node 24 (see `.nvmrc`; `fnm use` or `nvm use`) and pnpm through Corepack (the version is pinned in `package.json`).

```bash
pnpm install
cp .env.example .env.local
pnpm nx serve coinjar-web            # http://localhost:4200
```

## Common commands

```bash
pnpm nx run-many -t lint typecheck test build   # everything
pnpm nx affected -t lint typecheck test build   # changed projects only
pnpm nx e2e coinjar-web-e2e                     # Playwright (builds + vite preview)
pnpm nx graph                                   # dependency graph
pnpm commit                                     # Conventional Commit via Commitizen
```

## Structure

```
apps/coinjar-web        app shell: routing, providers, layout
apps/coinjar-web-e2e    Playwright tests (Page Objects in src/pages)
libs/shared/{ui,util,domain}
libs/budget/{data-access,state,feature-*}
```

The project guide (architecture, domain model, business rules, conventions) is in [CLAUDE.md](CLAUDE.md). The project is developed with an AI coding agent that follows it.
