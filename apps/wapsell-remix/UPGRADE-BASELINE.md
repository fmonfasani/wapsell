# React 19 / React Router 8 migration — execution baseline

## Objective

Establish a reproducible CI baseline before changing the application runtime. The approved target is React 19 with React Router 8 Framework Mode, while preserving the existing NestJS API, Prisma schema and migrations, API contracts, authentication and authorization behavior, Socket.IO events, transaction boundaries, and existing PWA behavior.

## Verified application state (GitHub main, 2026-12-06)

- Application: Remix 2.17.5, React 18.3.1.
- Router dependency resolved by the lockfile: React Router 6.30.4.
- Build: classic Remix compiler via `remix build`; `remix.config.ts` is present.
- Vite: present transitively in the lockfile, but not configured as the application bundler; no application `vite.config.ts` or direct React Vite plugin was found in the inspected baseline.
- Runtime: Docker builder, dependency, and runner images use `node:22.22-alpine`; `apps/wapsell-remix/package.json` and its lockfile declare Node `>=22.22.0`.
- TypeScript already targets ES2022 and uses bundler module resolution.
- Root route owns dynamic business/customer manifests and production service-worker registration. These behaviors must remain unchanged through the framework migration.
- Route modules use Remix loaders, actions, fetchers, revalidation, session utilities, SSR document exports, and streaming responses. This is a framework migration, not a safe bulk dependency bump.
- Current `remix.config.ts` has only `ignoredRouteFiles` and `serverModuleFormat`; no Remix v3 future flags are enabled there.

## Baseline evidence

The following GitHub Actions runs were inspected on baseline commit `0b97e3b6355ecd0937cbce9a10a85d78f4249f73`:

| Workflow | Run | Result |
|---|---:|---|
| Remix Quality — Migration | 54 / 47589290014 | success |
| Lint and Type Check (PR) | 39 / 47589290013 | success |
| Jest Tests | 70 / 47589290075 | success |
| B3 Tenant Isolation Candidate | 40 / 47589290056 | success |
| B4 Verification Infrastructure | 112 / 47589290038 | success |

The Remix Quality job reports its combined typecheck, lint, unit-test, and production-build job as successful. B3 tenant isolation passed. B4 shadow/enforce shards and aggregate API verification passed. These are CI results; no local or VPS execution is claimed here.

PR #6 (`chore(upgrade): establish React 19 / React Router 8 baseline`) merged baseline documentation. PR #7 merged only the Node 22.22 runtime-image and engine-floor alignment. **Neither PR migrated the application runtime**: current main still declares Remix 2.15-compatible packages and React 18.3.1, with the lockfile resolving Remix 2.17.5 and React Router 6.30.4.

## React Router 8 compatibility requirements

The official React Router v8 upgrade documentation specifies:

- Node.js 22.22.0 or newer.
- React and React DOM 19.2.7 or newer.
- Framework Mode requires Vite 7 or newer.
- React Router is ESM-only; TypeScript target/lib should be ES2022.

The Node and TypeScript baselines are aligned. React, React DOM, Vite, framework packages, and application configuration remain to be migrated and validated.

## Required migration sequence (refined after official guide review)

A direct jump from this Classic Remix compiler baseline to React Router 8 is not the supported low-risk path. The official guides describe an incremental sequence:

1. **Classic Remix → Remix Vite (remain on Remix v2).** Introduce the Vite plugin and Vite configuration while retaining the current Remix runtime and route behavior. Resolve configuration compatibility explicitly; do not assume every `remix.config.ts` option transfers unchanged.
2. **Adopt Remix v2 future flags on Vite.** Review and enable flags incrementally, including `v3_fetcherPersist`, `v3_relativeSplatPath`, `v3_throwAbortReason`, `v3_lazyRouteDiscovery`, and (after auditing loader/action serialization and response headers/status) `v3_singleFetch`. `v3_routeConfig` is a separate routing decision and must not be enabled without first verifying the current route convention and its migration path.
3. **Remix v2 → React Router v7 Framework Mode.** Follow the official package/import/config migration. Preserve the route tree and verify SSR, sessions/cookies, redirects, loaders/actions, fetchers, revalidation, error boundaries, streaming, and PWA behavior.
4. **Prepare React Router v7 for v8.** Upgrade to latest v7 and adopt the v8 future flags while still on v7: middleware, split route modules, Vite Environment API, pass-through requests, and trailing-slash-aware data requests. Audit the v8 breaking changes, including `meta`/matches `data` → `loaderData` and removal of `react-router-dom`.
5. **React Router v7 → v8.** Only after the previous compatibility work passes, update React Router packages and React/React DOM to the supported minimums and remove the now-default `future.v8_*` flags.

This sequencing keeps the approved final target unchanged while reducing the size of each compatibility jump.

## Execution guardrails

1. Do not change production or deploy from this branch.
2. Do not change database schema, Prisma migrations, API/DTO contracts, auth/authorization semantics, Socket.IO event contracts, or transaction boundaries.
3. Preserve the React Native application.
4. Do not apply `npm audit fix --force` or broad automated dependency overrides.
5. Keep framework migration isolated from business-feature changes.
6. Treat build, typecheck, lint, unit tests, E2E, and security audit as separate gates; do not infer one from another.
7. Preserve the current two-manifest behavior and service-worker lifecycle unless a separately validated change is required.

## Gate status

- **G0 — baseline reproducible:** passed in CI for the workflows listed above.
- **G1 — current frontend/API quality baseline:** required CI checks passed; no runtime migration was included in those runs.
- **F1.5 — React 19 / React Router 8 migration:** not yet implemented. The next implementation step is the bounded Classic Remix → Remix Vite transition, followed by the future-flag adoption sequence above.
- **Production:** unchanged by this work. No production deployment is claimed.

## Next technical sequence

1. Inventory route file conventions, route module exports/imports, session and cookie handling, redirects, fetchers, streaming/SSE, SSR assumptions, upload handling, and PWA behavior.
2. Introduce Remix Vite on the current Remix v2 runtime in this isolated branch.
3. Enable and validate future flags one at a time; explicitly test changed route matching, fetcher lifecycle, abort handling, lazy route discovery, and Single Fetch serialization/headers.
4. Migrate to React Router v7 Framework Mode, then adopt v8 compatibility flags and resolve deprecations.
5. Upgrade to React Router v8 and React 19.2.7+ only after the intermediate gates pass.
6. Run typecheck, lint, unit tests, production build, and critical E2E; compare behavior against the baseline before opening a merge-ready PR.


## Migration documentation package

The implementation contract and supporting records are maintained alongside this baseline:

- [ADR-001 — target decision and rejected alternatives](./ADR-001-react19-react-router8.md)
- [Execution plan — staged implementation, protected invariants, rollback and Definition of Done](./UPGRADE-EXECUTION-PLAN.md)
- [Validation matrix — gates, critical journeys and evidence template](./UPGRADE-VALIDATION-MATRIX.md)

The source-tree audit records 118 route modules and identifies the root document/PWA behavior, middleware, server integrations, CSS URL imports, Docker runtime and test-runner configuration. The detailed inventory and stage-specific checks are in the execution plan and validation matrix.

## Documentation closure status

- Target architecture and migration sequence: documented.
- Current runtime baseline and CI evidence: documented.
- Route/runtime compatibility audit scope: documented.
- Stage-by-stage implementation plan: documented.
- Protected invariants and explicit non-goals: documented.
- Validation matrix and PR evidence template: documented.
- Rollback and delivery constraints: documented.
- ADR for target and rejected alternatives: documented.
- Runtime migration: Stage A (Classic Remix → Remix Vite on Remix v2) is implemented in the current local candidate and has passed local quality/build/HTTP smoke checks. Stage A runtime commit `b7c5d7b4f208f673cc85b6b634dc7711521778ae` and Docker CI gate commit `154cfa6e5bbab29723380c85123ed38e041c60a7` are on the migration branch; CI rerun is pending on the updated head. The next implementation stage is Stage B (Remix v2 future flags); do not restart Stage A analysis unless new evidence exposes a regression.


## Verified G0 baseline (2026-12-06)

GitHub Actions completed successfully for commit `0b97e3b6355ecd0937cbce9a10a85d78f4249f73`:

- Frontend: locked dependency install, TypeScript typecheck, ESLint, Vitest unit tests, and production build — all passed.
- API: locked workspace dependency install, Prisma Client generation, TypeScript typecheck, production build, and read-only ESLint — all passed.
- B4 backend verification: all six enforce/shadow shards and both aggregate API verification jobs — passed.
- Remix migration quality workflow and PR quality gates — passed.

This establishes that the current Remix 2 / React 18 baseline is green under CI. It does not validate the React 19 / React Router 8 target because no runtime migration has been applied yet.

## Next gates

- G1: preserve this green baseline while preparing the framework migration; keep dependency/security work isolated from route behavior changes.
- F1.5: migrate Remix v2 route modules and runtime to React Router 8 Framework Mode with React 19 and Vite 7+, validating SSR, sessions, redirects, forms, fetchers, revalidation, error boundaries, PWA behavior, and SSE.
- Require a separate CI run on the migrated tree before declaring G1/F1.5 complete.
