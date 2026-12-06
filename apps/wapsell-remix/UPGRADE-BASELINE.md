# React 19 / React Router 8 — execution baseline

**Last verified:** 2026-12-06  
**Approved destination:** React 19 + React Router 8.x Framework Mode  
**Working branch:** `migration/full-otrarondamas`  
**Protected scope:** NestJS API, Prisma/PostgreSQL schema, API/auth/realtime contracts, business workflows, React Native app and production environment.

## Current repository state

### Mainline integration

PR #20 was merged into `main` as merge commit `ce18e49a7c02c09d235ce08ea5faf834908be84c`. It integrated the temporary React Router 7 Framework Mode bridge. It is an intermediate compatibility state, not the approved final framework target.

Exact PR head: `d23cc9cca591beb40c29121e027ef220f3d19409`.

Verified exact-head checks:
- Frontend install, typecheck, lint, unit tests and production build: passed.
- Remix migration quality (typecheck, lint, tests and build): passed.
- API install, Prisma generation, build, lint and typecheck: passed.
- B3 tenant isolation: passed.
- B4 shadow and enforce shards, including both aggregate verification jobs: passed.
- SonarCloud: passed.
- PR quality gates: passed.

The post-merge B4 run on `main` is a separate verification and must be evaluated on its own exact SHA. No production deployment is claimed.

### React 19 / React Router 8 candidate

The working branch `migration/full-otrarondamas` was fast-forwarded to the merged mainline before beginning the approved final upgrade.

Current candidate commit: `044652aa33b13625039e9a7e3d0528a9a99fddb0` (React Router 8.5.3, React 19.2.7).

Pinned framework/toolchain versions in `apps/wapsell-remix/package.json` and the regenerated lockfile:
- React / React DOM: `19.2.7`.
- React Router: `8.5.3`.
- `@react-router/node`, `@react-router/serve`, `@react-router/dev`, `@react-router/fs-routes`: `8.5.3` (published versions only).
- Vite: `8.4.1`.
- Node engine floor: `>=22.22.0`.
- React type packages: v19.

Framework configuration currently includes:
- `vite.config.ts` with the React Router Vite plugin and existing `~` alias.
- `react-router.config.ts` with SSR enabled and explicit app directory.
- `app/routes.ts` preserving flat file-based route discovery.
- `app/entry.client.tsx` using React 19 hydration and `HydratedRouter`.
- Docker runtime remains Node 22.22 Alpine and starts the Framework Mode server from `build/server/index.js`.

The lockfile was regenerated from a clean dependency graph by GitHub Actions run #47667480887. The previous RR7 lock graph produced an npm peer-dependency conflict; it was not bypassed with `--force` or `--legacy-peer-deps`.

## Validation state

| Gate | Current evidence | Status |
|---|---|---|
| PR #20 exact-head baseline | Frontend/API quality, B3, B4, Sonar and PR gates on `d23cc9c` | Passed |
| RR8 lockfile generation | Clean npm lockfile regeneration on candidate branch | Passed |
| RR8 clean install | Must run against candidate lockfile | Pending |
| RR8 typecheck | Must run against candidate source | Pending |
| RR8 lint | Must run against candidate source | Pending |
| RR8 unit tests | Must run against candidate source | Pending |
| RR8 production build | Must run against candidate source | Pending |
| Critical browser E2E | Route discovery, Single Fetch, auth/MFA and critical ERP journeys | Pending |
| Docker build and container health | Must run against RR8 production artifact | Pending |
| Dependency security audit | Socket.IO updated to 4.8.4; `minimatch` remains blocked by upstream fs-routes dependency range and API use; see PR #21 blocker | Blocked |
| Production cutover | Explicitly excluded; requires separate Owner authorization | Not authorized |

A successful lockfile generation is not evidence that installation, typecheck, tests, build, E2E or Docker runtime pass. The next app-path commit triggers the existing F0 and Remix migration quality workflows against the updated lockfile.

## Protected invariants

No changes are authorized to:
- NestJS API endpoints, DTOs, response/status semantics or API contracts.
- Prisma schema, migrations, PostgreSQL data or transaction boundaries.
- Authentication, authorization, sessions, cookies, MFA, tenant isolation or role semantics.
- Socket.IO/WebSocket events, Kafka topics or payloads.
- Checkout, payments, orders, inventory, cash, purchases or other business workflows.
- React Native application runtime.
- Business/customer PWA manifest selection, icon paths or service-worker lifecycle.
- Production secrets, infrastructure, domains or deployment configuration.

## Execution order

1. Complete RR8 clean install, typecheck, lint, unit tests and production build on the exact candidate SHA.
2. Fix migration-introduced incompatibilities without broad type suppressions or unsafe casts.
3. Run focused Chromium tests for lazy route discovery and Single Fetch, then critical auth/MFA, ERP, storefront, upload and PWA journeys.
4. Build and smoke-test the production Docker image, including `/api/health` and Docker HEALTHCHECK.
5. Resolve the remaining dependency advisories at source (upstream fs-routes/minimatch API and engine.io-client/ws) without overrides that break package APIs or weakening the gate.
6. Review the complete diff and exact-head CI before opening a merge-ready PR.
7. Keep production unchanged; cutover requires separate explicit authorization.

## Historical migration decisions

The approved staged path remains:
1. Remix Classic → Remix Vite.
2. Remix v2 future flags, individually validated.
3. React Router 7 Framework Mode as the temporary bridge.
4. React Router 8 compatibility requirements and API adjustments.
5. React Router 8 + React 19 as the final target.

PR #20 completed the bridge integration only. It did not complete the React 19 / React Router 8 migration.


## Latest verified progress — 2026-12-06

- PRs #19, #20, #21, #22 and #24 are merged. Current `main` after the dependency-audit correction is `ed7ca3314bb7f36aa84e42c7ed2d56256699cb0d`.
- Target frontend packages: React / React DOM `19.2.7`, React Router `8.5.3`, Vite `8.4.1`, Node engine `>=22.22.0`.
- PR #24 removed the five frontend audit findings without weakening the audit level: local clean install and audit passed with zero vulnerabilities; GitHub's exact-head dependency audit passed. It vendors the upstream fs-routes 8.5.3 distribution with a documented minimatch 11 API compatibility patch and scopes `ws@8.23.1` to `engine.io-client`.
- PR #24 exact-head gates passed: F0 frontend, Remix quality (including production build, Chromium E2E and Docker image/container smoke), B3 and all six B4 shards plus aggregate API verification.
- Stage D was subsequently validated in an isolated v7 bridge worktree at `ce18e49a7c02c09d235ce08ea5faf834908be84c`, with targeted isolated validation for split modules, Vite Environment API, pass-through redirects and trailing-slash data requests, followed by full combined validation with all five flags enabled together. See the updated execution plan and validation matrix for per-flag evidence.
- The Stage D follow-up PR #25 carries normalized pass-through URL handling, focused redirect tests and trailing-slash-aware Single Fetch coverage into the v8 target. It is not yet merged.
- No production deployment is claimed. The framework upgrade remains distinct from production rollout; root-repository security gates and deployment authorization must be evaluated independently.


## Stage D — React Router v7 v8-compatibility verification (2026-12-06)

**Bridge base:** `ce18e49a7c02c09d235ce08ea5faf834908be84c` (PR #20, React Router v7 Framework Mode). Validation was performed in an isolated worktree; the bridge was not merged or deployed again.

**All five official v8 compatibility flags were enabled together** in `react-router.config.ts`: `v8_middleware`, `v8_splitRouteModules`, `v8_viteEnvironmentApi`, `v8_passThroughRequests`, and `v8_trailingSlashAwareDataRequests`.

| Validation | Result |
|---|---|
| TypeScript typecheck | Passed |
| ESLint | Passed |
| Vitest | 85 files / 588 tests passed |
| Vite production build (client + SSR) | Passed; Vite Environment API experimental mode reported as expected |
| Chromium route discovery + Single Fetch | 5/5 passed, including a trailing-slash request to `/registro/_.data` returning HTTP 200 and `text/x-script` |
| Pass-through redirect regression | 9 focused tests passed across four legacy redirect routes; application query parameters are preserved and router transport parameters are not propagated |
| Middleware source audit | `app/middleware.ts` exports an unreferenced custom `authMiddleware`; no route `middleware`/`clientMiddleware` exports or call sites exist, so enabling the flag does not wire this legacy function or alter current route contracts |
| Docker / production deployment | Not run for the isolated v7 compatibility worktree; no deployment performed |

The Stage D follow-up is tracked in [PR #25](https://github.com/fmonfasani/wapsell/pull/25), branch `migration/rr8-stage-d-compat-validation`. It carries the normalized `url.search` redirect handling and regression coverage into the RR8 target branch. PR checks remain the final exact-head CI gate; this isolated local validation is not a substitute for those checks.


## React Router 8 cross-browser framework smoke (2026-12-06)

On main commit `c20a7a47c4a988c871afc375f6691aa075aea363`, the focused framework E2E suite was run locally with the three Playwright projects enabled: **15/15 passed** (Chromium, Firefox and WebKit), covering lazy route discovery, deep-link reload, client-side Single Fetch, loader cache headers and trailing-slash-aware data URLs.

The migration quality workflow now installs Chromium, Firefox and WebKit and runs these focused route-discovery/Single-Fetch specs in all three projects. This is framework transport/browser compatibility coverage; it does **not** claim the broader business journeys are covered. The legacy multi-browser business E2E suite remains an explicit gap until its stale fixtures/routes/credentials are repaired.
