# React 19 / React Router 8 — validation matrix

This matrix is the release gate for every framework migration stage. Record the exact commit SHA, command, result, duration, and artifact/log link in the PR. A check is not passed merely because a related workflow passed on a different SHA.

## 1. Required gates

| Gate | Scope | Evidence required | Failure policy |
|---|---|---|---|
| Dependency integrity | npm install and lockfile | `npm ci` succeeds from clean state; package and lockfile agree | Stop; never hand-edit lockfile |
| Type safety | Application TS | `npm run typecheck` exits 0 | Fix actual type incompatibilities; no blanket suppression |
| Static analysis | ESLint | `npm run lint` exits 0 | Fix migration-introduced violations; baseline unrelated issues separately |
| Unit tests | Vitest | `npm test` exits 0; test count recorded | Add regression tests for changed framework behavior |
| Production build | Framework/Vite build | `npm run build` exits 0; output files inspected | Stop before Docker/runtime |
| E2E | Playwright | `npm run test:e2e` passes critical journeys | No merge with unexplained failures |
| Docker build | Multi-stage image | Docker build succeeds using app directory as context | Check dependencies/output paths/runtime command |
| Container runtime | Production image | Container starts as non-root, port 3000 responds, health check passes | No deploy |
| CI | Exact PR head SHA | Required GitHub Actions checks all green | Pending/absent checks are not green |
| Contract invariants | API/auth/realtime/data | Diff review and targeted tests show no contract/schema change | Stop and isolate accidental changes |
| PWA | Manifests/service worker | Manifest selection, icons, install and SW registration verified | Stop if install identity or lifecycle changes |
| Security | Dependencies and runtime | Audit output reviewed, relevant findings dispositioned | No `npm audit fix --force` |

## 2. Critical regression journeys

| ID | Journey | Minimum assertions |
|---|---|---|
| AUTH-01 | Sign in | Existing credential flow, redirects, session cookie and role preserved |
| AUTH-02 | MFA | Enrollment/activation/challenge/recovery flows and error handling preserved |
| AUTH-03 | Google OAuth | Callback, state validation, account linking and redirect preserved |
| AUTH-04 | Logout | Session invalidated and protected routes reject subsequent requests |
| BIZ-01 | Business panel | Owner/staff access and tenant isolation preserved |
| BIZ-02 | Product/inventory | List, detail, create/update and stock-related actions preserve payloads |
| BIZ-03 | Orders/sales/checkout | Order lifecycle, payment callbacks, totals and transaction behavior unchanged |
| BIZ-04 | Cash/returns/deliveries | Loader/action behavior, validation and status transitions unchanged |
| CUST-01 | Storefront | Store slug/deep link, product detail and customer navigation work |
| CUST-02 | Customer account | Profile, addresses, purchase history and protected routes work |
| CHAT-01 | Messaging | Load history, send, attachments, unread/read and typing/event streams work |
| REAL-01 | Realtime | WebSocket/Socket.IO connect, auth, reconnect and event payloads preserved |
| FILE-01 | Upload/download | Multipart handling, content type, authorization and download headers preserved |
| API-01 | Health/resource routes | `/api/health`, stream/resource routes, status/headers and cancellation work |
| ROUTE-01 | Route matching | Nested routes, splats, optional params, route groups, trailing slash and deep-link refresh work |
| SSR-01 | SSR/document | Initial HTML, metadata, error boundary, redirects and hydration work |
| PWA-01 | Business install | `/panel` selects business manifest and existing icon paths |
| PWA-02 | Customer install | Customer routes select customer manifest and existing icon paths |
| PWA-03 | Service worker | Production-only registration, `/sw.js` availability and update lifecycle preserved |
| CSS-01 | Styles/assets | CSS URL imports, design tokens, fonts, images and production asset URLs resolve |

The route-family suite should sample each group and then expand to every route with custom loader/action behavior. The repository contains 118 route modules at the time of this inventory; this number must be refreshed if the route tree changes.

## 3. Stage-specific validation

### Stage A — Remix Vite on Remix v2

- Use Vite 6.4.x with Remix 2.17.5; do not use Vite 7 until the React Router v8 target stage because Remix 2.17.5 peer dependencies allow Vite 5/6 only.
- Confirm Vite config resolves the same route directory and route IDs.
- Confirm dev server and production build both use Vite.
- Confirm server and client entry behavior, SSR document rendering and hydration.
- Confirm `?url` CSS imports and public asset paths.
- Confirm Docker copies the actual generated `build/client` and `build/server` output; production server entry is `build/server/index.js`.
- Confirm the runtime server starts with the new server build output and health endpoint responds.
- React stays 18.3.1; no React Router major upgrade.

### Stage B — Remix v2 future flags

For each flag, record a separate PR/commit and compare behavior before/after:
- fetcher persistence and pending-state lifecycle;
- relative splat navigation and redirects;
- abort reason propagation;
- lazy route discovery on deep links and refresh;
- Single Fetch response serialization, headers, cookies, redirects, status and streaming;
- route config only with a separately approved route-convention change.

### Stage C — React Router v7 Framework Mode

- Package and import migration audit.
- Generated route types and route config.
- Sessions/cookies, auth callbacks, loaders/actions, fetchers and revalidation.
- Middleware, SSR, streaming and resource routes.
- No change to NestJS contracts or business behavior.

### Stage D — v7 v8-compatibility flags

| Flag | Focused evidence | Result |
|---|---|---|
| `v8_middleware` | Combined five-flag typecheck/lint/unit/build; source audit finds no route middleware exports; `app/middleware.ts` contains an unreferenced custom `authMiddleware` | Pass; no middleware activation |
| `v8_splitRouteModules` | Production build with flag alone; route-discovery E2E in combined run | Pass |
| `v8_viteEnvironmentApi` | Production build with flag alone; Vite Environment API confirmed in combined build log | Pass |
| `v8_passThroughRequests` | Four legacy redirects use normalized `url.search`; transport parameters excluded; typecheck/lint and 9 focused tests | Pass |
| `v8_trailingSlashAwareDataRequests` | Chromium test for `/registro/_.data`, HTTP 200 and Single Fetch content type; 3/3 Single Fetch E2E | Pass |

**Combined:** all five flags enabled on v7 bridge commit `ce18e49a7c02c09d235ce08ea5faf834908be84c`; typecheck, lint, 85 Vitest files / 588 tests, production build and 5/5 focused Chromium E2E passed.

**Disposition:** all applicable compatibility behaviors validated. Middleware is not currently used by route modules; `app/middleware.ts` is unreferenced and will not be wired as part of this upgrade. PR #25 carries the pass-through URL correction and regression tests to the v8 target.

### Stage E — React Router v8 / React 19

- Confirm exact minimum/selected package versions in lockfile.
- Confirm React/React DOM/type packages are mutually compatible.
- Audit changed metadata/matches APIs and removed packages.
- Re-run the complete matrix, not only build/typecheck.

## 4. Evidence template for each PR

Copy into the PR description and complete:

| Field | Value |
|---|---|
| Stage | |
| PR / branch | |
| Tested commit SHA | |
| Node/npm versions | |
| `npm ci` | |
| Typecheck | |
| Lint | |
| Unit tests (passed/total) | |
| Production build | |
| E2E (browser and passed/total) | |
| Docker build | |
| Container health check | |
| Contract diff reviewed | |
| PWA checks | |
| Security review | |
| CI run links | |
| Known failures / exclusions | |
| Rollback commit | |

## 5. Baseline interpretation

Existing successful CI runs on the pre-migration baseline prove only that the inspected baseline passed those workflows at that commit. They do not prove any migration stage. Every gate must be rerun against the exact candidate commit. If a workflow does not execute for the PR, record it as not run and resolve the workflow trigger/required-check configuration before treating the PR as merge-ready.


## 6. Candidate evidence — migrated Remix v2 and future-flag stages

### Stage A — Classic Remix to Remix Vite

| Check | Candidate result |
|---|---|
| Clean `npm ci` | Passed locally |
| Typecheck | Passed locally and in exact-head CI |
| ESLint | Passed locally and in exact-head CI |
| Vitest | 81 files / 574 tests passed locally; exact-head CI passed |
| Vite production build | Passed locally and in exact-head CI |
| Development/SSR smoke | `/api/health`, login, homepage, CSS and both PWA manifests returned HTTP 200 |
| Docker image build | Passed in Remix Quality — Migration #86 |
| Production container smoke | Passed in Remix Quality — Migration #86; `/api/health` returned HTTP 200 and Docker HEALTHCHECK reported healthy |
| F0 baseline | Migration #82 passed |
| B4 verification | Latest post-merge main run #47600192517 passed all six enforce/shadow shards and both aggregate API verification jobs |
| Broad Playwright E2E | Not run; existing suite contains stale routes/credentials and requires a valid integration fixture |

### Stage B — merged future flags

| Flag | PR | Verification |
|---|---:|---|
| `v3_throwAbortReason` | #8 | Exact-head Remix quality, Docker build and container smoke passed |
| `v3_fetcherPersist` | #11 | Exact-head quality, Jest, lint/typecheck, B3 and B4 passed; source audit records fetcher lifecycle risks |
| `v3_relativeSplatPath` | #12 | Focused legacy-dashboard redirect tests and exact-head Remix quality, Jest, lint/typecheck, Sonar, B3 and B4 passed |

### Stage B — merged Remix v2 future flags

| Flag | PR | Exact-head evidence |
|---|---:|---|
| `v3_throwAbortReason` | #8 | Remix quality and Docker build/container smoke passed |
| `v3_fetcherPersist` | #11 | Quality, Jest, lint/typecheck, B3 and B4 passed |
| `v3_relativeSplatPath` | #12 | Focused redirect regression plus quality, Jest, lint/typecheck, Sonar, B3 and B4 passed |
| `v3_lazyRouteDiscovery` | #13 | 27/27 exact-head checks passed on `8c7cae718b0d9da03f4d5d4e858606850d69b8a7`; merged as `b89f292150d4e51163fb13ed9dd90520c8d93bcd` |

### Current candidate — `v3_singleFetch`

| Check | Candidate result |
|---|---|
| Route inventory | 118 route modules reviewed |
| `json()` usage | 52 route modules import the Remix `json` helper after PR #16 health-resource, PR #17 platform-adoption, PR #18 platform-activity and PR #19 platform-audit conversions; remaining wrappers stay until route-by-route review |
| `defer()` usage | None found in route modules |
| `clientLoader` | None found |
| Route-level `headers` exports | None found; response-header merging needs explicit review before v7 |
| Resource routes | `/api/health` JSON and `/api/stream` SSE contracts identified for preservation |
| Type augmentation | Added under `app/types/single-fetch.d.ts`, included by `tsconfig.json` |
| Browser regression | Added focused Chromium test for client-side `.data` navigation and loader data |
| Container smoke | Extended to validate `/api/health` JSON payload |
| PR #16 exact-head CI | Passed on `7d25719b39f68b0d8887e4afc91de67fb4f48ea0`; typecheck, lint, unit tests, production build, API checks, B3/B4 and Sonar passed; merged as `3318045d5387b7b5056bb6f7f5ff43a0c8463828` |
| PR #17 exact-head CI | Passed on `7965733a9ef8ed68ae66c6221a0cc381f4aed8cf`; Remix/frontend/API checks, B3/B4, CI script verification and Sonar passed; merged as `efbe24afcc2580c8beb738c1db98d739dcf6a02c` |
| PR #18 exact-head CI | Passed on `eafb88975f37179f98c02ed592606ebf76dcd09f`; Remix/frontend/API quality, production builds, Chromium Single Fetch/lazy route discovery, B3/B4 (all six shards plus aggregate verification), SonarCloud and CI script verification passed; merged as `a87280d306f92efcfb7d75bc778406f406adb75d` |
| PR #19 platform-audit candidate | In progress; exact-head CI required before merge |
| Broad multi-browser business E2E | Not run; legacy fixtures/routes/credentials remain a separate task |

The v7 Framework Mode stage is a mandatory intermediate bridge to the requested React Router v8 + React 19 target, not the final migration destination. The initial review of all three custom `shouldRevalidate` implementations is complete; seven custom response-header routes still need explicit `data()`/header-merging regression coverage. Migrate deprecated `json()`/`defer()` response patterns incrementally and adopt the required route configuration without changing the existing public route contract.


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
