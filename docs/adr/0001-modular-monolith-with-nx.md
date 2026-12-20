# 0001. Modular monolith with Nx

- Status: accepted
- Date: 2026-12-20

## Context

CoinJar replaces Excel files with web apps. The first app is a household budget; more are planned (see ADR 0002). Business logic (money, categories, summaries) must stay testable without a UI, and a second app must be able to reuse the parts that are truly shared without pulling in the first app's internals.

## Decision

Each app is one deployable made of Nx libraries ("modular monolith"), not micro-frontends or separate services.

- Libraries are tagged on two axes: `scope:*` (business module: `budget`, `shared`, later `kpir` and `dayoff`) and `type:*` (layer: `ui`, `util`, `domain`, `data-access`, `state`, `feature`, `app`).
- `@nx/enforce-module-boundaries` in `eslint.config.mjs` enforces which tags may depend on which, and `bannedExternalImports` keeps `util` and `domain` free of React, MUI and state libraries.
- A library is reached only through its `index.ts`.
- Lint fails on a violation, so review discusses design, not import paths.

## Alternatives considered

- **Single `src/` folder with conventions.** Cheapest, but nothing stops a feature from importing another feature's internals; the rules live only in people's heads.
- **Micro-frontends or multiple services.** Independent deploys are not needed for one person's tools. They would add versioning and runtime integration cost for no benefit.
- **Folders plus an ESLint `no-restricted-imports` config.** Possible, but Nx already knows the project graph, so tags and `affected` come for free.

## Consequences

- One build, one version of every dependency per app; refactors across modules are one PR.
- New libraries must carry the right tags, or lint and the graph will not protect them.
- Discipline needed: shared code moves down a layer instead of being imported sideways. `pnpm nx graph` is the architecture diagram and must stay free of cycles.
