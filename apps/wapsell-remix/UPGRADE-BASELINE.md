# React 19 / React Router 8 migration — execution baseline

## Objective

Establish a reproducible CI baseline before changing the application runtime. The approved target is React 19 with React Router 8 Framework Mode, while preserving the existing NestJS API, Prisma schema and migrations, API contracts, authentication and authorization behavior, Socket.IO events, transaction boundaries, and the existing PWA behavior.

## Verified application state (GitHub main, 2026-12-06)

- Application: Remix 2.17.5, React 18.3.1.
- Router dependency resolved by the lockfile: React Router 6.30.4.
- Build: classic Remix compiler via `remix build`; `remix.config.ts` is present.
- Vite: present transitively in the lockfile, but not configured as the application bundler; no application `vite.config.ts` or direct React Vite plugin was found in the inspected baseline.
- Runtime: Docker builder, dependency, and runner images use `node:22.22-alpine`; `apps/wapsell-remix/package.json` and its lockfile declare Node `>=22.22.0`.
- TypeScript already targets ES2022 and uses bundler module resolution.
- Root route owns dynamic business/customer manifests and production service-worker registration. These behaviors must remain unchanged through the framework migration.
- Route modules use Remix loaders, actions, fetchers, revalidation, session utilities, SSR document exports, and streaming responses. This is a framework migration, not a safe bulk dependency bump.

## Baseline evidence

The following GitHub Actions runs were inspected on the migration baseline commit `0b97e3b6355ecd0937cbce9a10a85d78f4249f73`:

| Workflow | Run | Result |
|---|---:|---|
| Remix Quality — Migration | 54 / 47589290014 | success |
| Lint and Type Check (PR) | 39 / 47589290013 | success |
| Jest Tests | 70 / 47589290075 | success |
| B3 Tenant Isolation Candidate | 40 / 47589290056 | success |
| B4 Verification Infrastructure | 112 / 47589290038 | success |

The Remix Quality job reports its combined typecheck, lint, unit-test, and production-build job as successful. B3 tenant isolation passed. B4 shadow/enforce shards and aggregate API verification passed. These are CI results; no local or VPS execution is claimed here.

PR #6 (`chore(upgrade): establish React 19 / React Router 8 baseline`) merged the baseline documentation. PR #7 merged only the Node 22.22 runtime-image and engine-floor alignment. **Neither PR migrated the application runtime**: the current main package still declares Remix 2.15-compatible packages and React 18.3.1, with the lockfile resolving Remix 2.17.5 and React Router 6.30.4.

## React Router 8 compatibility requirements

The official React Router v8 upgrade documentation currently specifies:

- Node.js 22.22.0 or newer.
- React and React DOM 19.2.7 or newer.
- Framework Mode requires Vite 7 or newer.
- React Router is ESM-only; TypeScript target/lib should be ES2022.

The Node and TypeScript baselines are aligned. React, React DOM, Vite, framework packages, and application configuration remain to be migrated and validated.

## Execution guardrails

1. Do not change production or deploy from this branch.
2. Do not change database schema, Prisma migrations, API/DTO contracts, auth/authorization semantics, Socket.IO event contracts, or transaction boundaries.
3. Preserve the React Native application.
4. Do not apply `npm audit fix --force` or broad automated dependency overrides.
5. Keep the React Router migration isolated from business-feature changes.
6. Treat build, typecheck, lint, unit tests, E2E, and security audit as separate gates; do not infer one from another.
7. Preserve the current two-manifest behavior and service-worker lifecycle unless a separately validated change is required.

## Gate status

- **G0 — baseline reproducible:** passed in CI for the workflows listed above.
- **G1 — current frontend/API quality baseline:** required CI checks passed; no runtime migration was included in those runs.
- **F1.5 — React 19 / React Router 8 migration:** not yet implemented. The next step is a bounded compatibility spike for Framework Mode/Vite 7, followed by package/config migration and route-module compatibility work on this isolated branch.
- **Production:** unchanged by this work. No production deployment is claimed.

## Next technical sequence

1. Complete a source inventory of route module exports/imports, session and cookie handling, redirects, fetchers, streaming/SSE, SSR assumptions, and PWA behavior.
2. Add React Router Framework Mode with Vite 7 in the isolated migration branch; retain the existing API and route behavior.
3. Replace Remix runtime/configuration packages and imports in controlled batches.
4. Validate SSR, sessions, redirects, forms, fetchers, revalidation, error boundaries, deep links, service-worker registration, and both manifests.
5. Run typecheck, lint, unit tests, production build, and critical E2E; compare behavior against the baseline before opening a merge-ready PR.
