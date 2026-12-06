# React 19 / React Router 8 migration — execution baseline

## Objective

Establish a reproducible CI baseline on this migration branch before changing the application runtime. The target is React 19 with React Router 8 Framework Mode, while preserving the existing NestJS API, Prisma schema and migrations, API contracts, authentication and authorization behavior, Socket.IO events, and transaction boundaries.

## Current application state

- Application: Remix 2.17.5, React 18.3.1.
- Router dependency resolved by the lockfile: React Router 6.30.4.
- Build: classic Remix compiler via `remix build`; `remix.config.ts` is present.
- Vite: present transitively in the lockfile, but not configured as the application bundler; no application `vite.config.ts` or direct React Vite plugin was found in the inspected baseline.
- Runtime image: Node 22 Alpine; the runtime target for React Router 8 requires Node 22.22 or newer and Vite 7 or newer.
- Route modules use Remix loaders, actions, fetchers, revalidation, session utilities, SSR document exports, and streaming responses. This is a framework migration, not a safe bulk dependency bump.

## Execution guardrails

1. Do not change production or deploy from this branch.
2. Do not change database schema, Prisma migrations, API/DTO contracts, auth/authorization semantics, Socket.IO event contracts, or transaction boundaries.
3. Preserve the React Native application.
4. Do not apply `npm audit fix --force` or broad automated dependency overrides.
5. Capture CI baseline results before implementing runtime migration.
6. Treat build, typecheck, lint, unit tests, and security audit as separate gates; do not infer one from another.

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
