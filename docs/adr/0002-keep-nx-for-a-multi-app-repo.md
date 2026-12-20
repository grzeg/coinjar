# 0002. Keep Nx for a multi-app repo, no custom generators

- Status: accepted
- Date: 2026-12-20

## Context

The repo started as a practice ground for Nx. The goal changed: it now holds three personal apps (household budget, KPiR, holiday costs) that the author wants to use. Custom Nx plugins and generators were planned as a showcase, which is no longer a goal. Turborepo was considered as a lighter alternative.

## Decision

- Keep Nx as the monorepo tool.
- Do not build a custom plugin or custom generators. Use the standard Nx generators (`@nx/react:library`) and pass the tags by hand.
- Use Nx where it pays for itself: inferred targets, module boundaries with tags, `nx affected` in CI and the remote cache.

## Alternatives considered

- **Turborepo.** Simpler and common in Next.js and Vercel projects, but it has no equivalent of enforced module boundaries (the main reason to use a monorepo here) and weaker generators. Migrating now would cost little, but the foundation (boundaries, CI, cache) already works.
- **pnpm workspaces only.** No task graph or cache; every CI run would build everything.
- **Custom generators for `library`, `ui-component`, `feature-view`.** Useful at team scale. With one author and about 20 libraries, forgetting a tag is the only real risk, and lint already catches an untagged or mis-tagged project through the constraints.

## Consequences

- Less tooling code to maintain; milestone "Nx plugin and generators" is removed from the plan.
- New libraries need their tags typed correctly. If this proves error-prone, add one small local `library` generator that applies the tags, as a new ADR.
- Nx plugins already infer correct `inputs`, `outputs` and `dependsOn` (verified with `nx show project`), so `targetDefaults` stay minimal; `sharedGlobals` lists `tsconfig.base.json` and the root Vitest config.
