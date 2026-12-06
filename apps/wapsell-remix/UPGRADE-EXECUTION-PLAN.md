# React 19 / React Router 8 — execution plan

## 1. Purpose and completion target

Upgrade the Wapsell web application from the Classic Remix runtime (Remix 2.17.5, React 18.3.1, React Router 6.30.4) to React 19 and React Router 8 Framework Mode, using the supported incremental migration path.

This plan is the implementation contract for the migration branch. Stage-specific implementation state and evidence are recorded in section 8 and `UPGRADE-VALIDATION-MATRIX.md`; a local pass is not equivalent to CI, Docker or production verification.

### Final target

- React and React DOM: 19.2.7 or newer, same compatible version.
- React Router: v8 Framework Mode packages, ESM runtime.
- Vite: 7 or newer, Framework Mode plugin/configuration.
- Node.js: 22.22.0 or newer (already aligned in the Dockerfile and package engine).
- TypeScript: ES2022 target and bundler resolution (already aligned).
- SSR production server and Docker image remain operational.
- Existing product behavior and external contracts remain unchanged.

Exact package versions must be selected from official compatibility requirements and the current npm registry at implementation time, then pinned consistently in package.json and package-lock.json. Do not infer compatibility from semver ranges or manually edit lockfile resolutions.

## 2. Current application facts

Verified against the migration branch source tree:

| Area | Current evidence | Migration implication |
|---|---|---|
| Framework | Remix 2.17.5 resolved from `^2.15.0` | Keep Remix v2 while moving to Vite |
| React | React / React DOM 18.3.1 | Upgrade only in the final RR8 phase |
| Router | React Router 6.30.4 in lockfile | Follow the v7 bridge before v8 |
| Compiler | `remix build`, `remix dev`, `remix-serve` | Replace Classic compiler with Remix Vite first |
| Config | `remix.config.ts` contains `ignoredRouteFiles` and `serverModuleFormat: "esm"` | Translate supported options to Vite config; remove obsolete config only after validation |
| Routes | 118 route modules | Audit route conventions and route matching before any route-config change |
| Route groups | 49 business, 28 customer, 13 platform, 14 auth-related, 2 API, 12 other | Use route-family regression coverage |
| Root document | `app/root.tsx` owns document shell, dynamic manifests and service-worker registration | Preserve document, manifest, stylesheet and PWA behavior |
| CSS | Root imports CSS using `?url` | Verify Vite CSS URL handling and production asset output |
| Middleware | `app/middleware.ts` exists | Audit runtime support and request/response semantics during framework conversion |
| Server integrations | API, auth, buyer/customer sessions, Kafka, realtime, WebSocket, tenant, store, MFA, password and map services | Preserve server-only boundaries and all external contracts |
| Unit tests | Vitest config includes `tests/**/*.test.ts(x)` | Verify actual test inventory; add migration regression tests where absent |
| E2E | Playwright config targets `tests/e2e`, three browser projects | Ensure the E2E suite exists and run critical flows |
| Deployment | Multi-stage Node 22.22 Alpine Dockerfile; runtime uses `@remix-run/serve` | Adapt runtime command/output path for Vite without changing health endpoint |

The 118-route count is a source-tree count, not a guarantee that all routes are covered by tests.

## 3. Migration stages and commit boundaries

Each stage is a separately reviewable change. Do not combine multiple major framework transitions into one commit.

### Stage A — Classic Remix to Remix Vite (Remix v2 only)

1. Select a mutually compatible Remix v2 package set from the current official Remix v2 release line.
2. Add the Remix Vite plugin and a Vite 6.4.x configuration. Remix 2.17.5 declares Vite peer support for `^5.1.0 || ^6.0.0`; Vite 7 is reserved for the React Router v8 target stage.
3. Move supported compiler options from `remix.config.ts` into `vite.config.ts`; confirm ignored route behavior and server module format explicitly.
4. Add/verify Remix Vite client and server entry modules using the existing document and SSR behavior. Do not invent entry code before checking current conventions and official defaults.
5. Update scripts from Classic compiler commands to the Remix Vite commands.
6. Update the Docker build and production server invocation to `build/server/index.js` and the Vite `build/client` output. Preserve Node 22.22, non-root runtime, port 3000 and `/api/health` health check. Keep the Vite dev server on port 3000 to preserve the existing Playwright base URL.
7. Regenerate the lockfile with npm; never hand-edit lockfile dependency graphs.
8. Keep React 18 and existing Remix v2 APIs in this stage.

**Exit criteria:** clean install, Vite dev server on port 3000, production build, typecheck, lint, unit tests, critical E2E, Docker build, container health check. No route/API/PWA regression.

### Stage B — Remix v2 future flags

Enable one flag per focused change, after reviewing the official migration guide and application usage:

- `v3_fetcherPersist`: verify fetcher state lifetime, pending states and navigation behavior.
- `v3_relativeSplatPath`: verify nested and splat route navigation, links and redirects.
- `v3_throwAbortReason`: verify abort/cancellation paths and error boundaries.
- `v3_lazyRouteDiscovery`: verify route discovery and deep-link refresh behavior.
- `v3_singleFetch`: only after auditing loader/action response serialization, status codes, headers, cookies, redirects and streaming.
- `v3_routeConfig`: separate decision; do not enable as routine cleanup. It changes route configuration conventions and requires a dedicated route inventory and route matching review.

**Exit criteria:** each flag has a dedicated regression result and can be isolated/reverted independently.

### Stage C — Remix v2 to React Router v7 Framework Mode (mandatory bridge to v8)

1. Follow the official package and import migration exactly.
2. Convert framework configuration and generated type conventions.
3. Remove Remix-specific packages only when the official migration path says they are replaced.
4. Preserve route filenames and route behavior initially; avoid opportunistic route restructuring.
5. Validate loaders, actions, sessions, cookies, redirects, fetchers, revalidation, error boundaries, SSR, streaming, middleware and resource/API routes.

**Exit criteria:** complete quality matrix passes on React Router v7 Framework Mode, with no unreviewed deprecation or compatibility warning.

### Stage D — React Router v7 v8-compatibility flags

**Status: individually validated on the React Router v7 bridge commit `ce18e49a7c02c09d235ce08ea5faf834908be84c`; the corresponding regression coverage and pass-through fixes are being delivered in PR #25.**

| Future flag | Isolated validation on v7 | Result |
|---|---|---|
| `v8_middleware` | Combined five-flag typecheck, lint, unit tests and build; middleware source audit | Passed in combined validation. `app/middleware.ts` exports a custom `authMiddleware` function but has no imports/call sites; no route module exports `middleware`/`clientMiddleware`. The v8 flag does not automatically wire this legacy function. |
| `v8_splitRouteModules` | Production build with only this flag enabled; combined route-discovery E2E | Passed. |
| `v8_viteEnvironmentApi` | Production build with only this flag enabled; combined production build | Passed; combined build confirmed Vite Environment API usage. |
| `v8_passThroughRequests` | Typecheck, lint and focused legacy-redirect tests with transport query parameters | Passed; 9/9 tests. Four redirect loaders use normalized `url.search`, preserving application query parameters while excluding `_routes`/index transport parameters. |
| `v8_trailingSlashAwareDataRequests` | Typecheck and focused Chromium Single Fetch tests | Passed; 3/3 E2E tests. Direct `/registro/_.data` returned HTTP 200 with the Single Fetch content type. |

Combined validation with all five flags enabled also passed: 85 Vitest files / 588 tests, typecheck, lint, production build and 5/5 focused Chromium E2E tests.

The v8 target removes these future flags because the corresponding behaviors are defaults. The v8 configuration explicitly sets `splitRouteModules: true`. Middleware remains intentionally unused: `app/middleware.ts` contains an unreferenced custom `authMiddleware` function. Wiring it into the RR8 route pipeline would change authorization architecture and is outside this framework-only migration.

**Exit criteria:** satisfied for the v7 compatibility behavior; PR #25 carries the final regression tests and normalized-URL fixes into the v8 target.

### Stage E — React Router v8 and React 19

1. Upgrade React Router packages to v8.
2. Upgrade `react`, `react-dom`, `@types/react` and `@types/react-dom` to compatible versions; React and React DOM must match.
3. Remove v8 future flags that become defaults.
4. Resolve type/runtime incompatibilities deliberately; do not suppress types broadly or add unsafe casts to force the build.
5. Run all quality, security, Docker and smoke checks.
6. Verify production artifact startup locally/CI. Production deployment remains a separate explicitly authorized operation.

**Exit criteria:** target versions confirmed from lockfile, all gates green, no prohibited contract changes, PR reviewed and merge-ready.

## 4. Mandatory application compatibility audit

Before and during implementation, search and record every usage of:

- `@remix-run/*`, `react-router`, `react-router-dom`, `useMatches`, `useRouteLoaderData`, `meta`, `links`, `headers`, `handle`, `shouldRevalidate`;
- `loader`, `action`, `clientLoader`, `clientAction`, `defer`, `redirect`, `json`, `data`, `isRouteErrorResponse`;
- `useFetcher`, `useFetchers`, `useNavigation`, `useRevalidator`, `useSubmit`, `useNavigate`, `useLocation`;
- cookies, sessions, flash messages, auth callbacks, CSRF, redirects and response headers;
- streaming responses, abort signals, SSE/resource routes, file uploads and multipart handling;
- middleware, WebSocket/Socket.IO, Kafka and tenant resolution;
- CSS `?url`, static assets, fonts, icons, manifests and service worker;
- route IDs, splat/nested routes, optional segments, trailing slashes and deep links.

The audit must classify each result as: no change, configuration-only, code migration, behavior-sensitive, or blocked pending design decision. Record affected file paths and tests in the PR.

## 5. Protected invariants

The framework upgrade must not alter:

- NestJS API routes, request/response DTOs, status codes or serialization contracts;
- authentication, authorization, role/tenant isolation, session semantics, cookies, token handling or MFA behavior;
- Socket.IO/WebSocket event names, payloads, delivery semantics or reconnect behavior;
- Kafka topic names, event payloads or producer/consumer semantics;
- database schema, Prisma schema/migrations, transaction boundaries or persistence semantics;
- React Native application packages or runtime;
- business calculations, checkout/payment behavior, order/inventory logic or business workflows;
- PWA install identity, the business/customer manifest selection, icon paths, service-worker registration/update lifecycle;
- public URLs and deep-link behavior unless separately approved.

If an invariant requires a product or architecture decision to change, stop that change and record the decision required. Do not silently expand scope.

## 6. Delivery and rollback policy

- Work only on the migration branch and its PR until all gates pass.
- No production deploy, database migration, secret change, domain/DNS change or infrastructure mutation as part of framework migration.
- Preserve a known-good main commit and retain the ability to revert each stage independently.
- If a stage breaks behavior, revert that stage's commit rather than stacking speculative fixes.
- Do not merge while required checks are pending, failing, skipped without justification, or absent.
- A successful build is not equivalent to successful E2E, Docker runtime, security, CI, or production validation.
- A merged PR is not a completed production rollout; production rollout requires its own authorization and verification.

## 7. Definition of Done

The migration is complete only when all are true:

1. Lockfile resolves React 19.2.7+, matching React DOM, React Router 8 and Vite 7+.
2. No Classic Remix compiler or obsolete Remix runtime packages remain unless explicitly required and documented.
3. Production build, SSR startup and Docker health check pass.
4. Typecheck, lint and all unit tests pass.
5. Critical E2E passes in Chromium, Firefox and WebKit, or documented browser-specific exclusions are approved.
6. Authentication, business panel, customer storefront, checkout/order, messaging/realtime, uploads and PWA smoke tests pass.
7. API/database/auth/socket/Kafka/tenant invariants remain unchanged.
8. Dependency/security checks are reviewed; no forced broad remediation.
9. CI is green for the exact PR head SHA.
10. Final diff and PR are reviewed; no production deploy is implied.

## 8. Current implementation status and next engineering action

### Stage A — complete and integrated into `main`

- Classic Remix compiler was migrated to Remix Vite while retaining Remix 2.17.5, React 18.3.1 and React Router 6.30.4.
- Vite 6.4.6 is used because Remix 2.17.5 supports Vite 5/6; Vite 7 remains reserved for the React Router 8 Framework Mode stage.
- Scripts, production server entry and Docker runtime were updated to the Vite build output. Server-only platform logic and shared auth/password constants were separated to preserve client/server boundaries.
- The 118 route modules, API contracts, authentication semantics, PWA manifests and service-worker behavior were preserved.
- PR #8 is merged. On its exact candidate SHA `6e40abea591cb84d89ee42c38660c0bc78728df4`, Remix Quality — Migration #86 passed typecheck, lint, unit tests, production build, Docker image build and production-container smoke. F0 Baseline #82 passed. Local evidence was 81 Vitest files / 574 tests plus development, SSR, health, CSS and PWA HTTP smoke checks.
- Playwright business E2E was not run at Stage A; the legacy suite contains stale routes and hard-coded credentials. A focused, backend-independent browser test is now being added for lazy route discovery.

### Stage B — Remix v2 future flags integrated into main

| Flag | Change | Evidence |
|---|---|---|
| `v3_throwAbortReason` | Changes the error thrown for aborted server requests to `request.signal.reason`; no custom error handler branches on the previous message | Included in merged PR #8; exact-head Remix quality/Docker checks passed |
| `v3_fetcherPersist` | Pending fetchers survive owner unmount until idle; source audit covers route/components/hooks and the implications for mutations and redirects | PR #11 merged; exact-head quality, Jest, lint/typecheck, B3 and B4 passed |
| `v3_relativeSplatPath` | Changes relative path resolution under multi-segment splat routes | PR #12 merged; audit found one loader-only splat with an absolute redirect; focused redirect tests and exact-head Remix quality, Jest, lint/typecheck, Sonar, B3 and B4 passed |

The post-merge B4 Verification Infrastructure run on main after PR #13, `47604890640`, completed successfully: all six enforce/shadow shards and both aggregate API verification jobs passed.

### Stage B — Remix v2 future flags integrated into main

All four approved, isolated future-flag changes are now merged:
- `v3_throwAbortReason`, `v3_fetcherPersist` and `v3_relativeSplatPath` were merged in PRs #8, #11 and #12.
- `v3_lazyRouteDiscovery` was merged in PR #13. Exact candidate SHA: `8c7cae718b0d9da03f4d5d4e858606850d69b8a7`; merge commit: `b89f292150d4e51163fb13ed9dd90520c8d93bcd`.
- PR #13 passed all 27 exact-head checks, including Remix Quality, Jest, lint/typecheck, B3, B4 and SonarCloud. Sonar Quality Gate passed with 0 new issues and 0 security hotspots.
- Post-merge B4 on `main` run #47604890640 passed: all six enforce/shadow shards and both aggregate API verification jobs succeeded.

### Current candidate — Single Fetch preparation

- Candidate branch: `migration/react-router-v7-bridge-single-fetch-20261206`.
- `v3_singleFetch` is enabled independently in the Remix Vite configuration, with the Future type augmentation in `app/types/single-fetch.d.ts` (included by the app TypeScript project).
- `SINGLE-FETCH-MIGRATION-AUDIT.md` records the 118-route inventory, current resource routes, response-header and revalidation risks, and the migration work intentionally deferred.
- The candidate adds a Chromium client-navigation test that verifies a `.data` request and checks the loader result, and extends the production-container smoke to validate the external health JSON payload.
- This candidate is not complete until exact-head CI passes. Existing `json()` response wrappers remain for Remix v2 compatibility and will be migrated incrementally before React Router v7.

### Remaining Stage B work

- Initial action 4xx/5xx revalidation and all three custom `shouldRevalidate` implementations have been inspected; retain targeted regression coverage for MFA activation, cart sync/order and delivery quotes.
- Convert custom response status/header handling to `data()` where needed and add route header merging for data requests; seven route modules have custom response headers and no route-level `headers` exports currently exist.
- Migrate `json()` wrappers route-by-route to naked object returns; preserve externally consumed resource routes as explicit HTTP `Response` values.
- `v3_routeConfig` remains a separate route-convention migration. Preserve the 118 file-based route modules through an explicit route-config adapter rather than opportunistic route renaming.
- Full multi-browser business E2E remains a separate fixture-repair task; focused Chromium migration tests do not substitute for it.

### Stage C — required React Router v7 bridge, not the target

The v7 Framework Mode step is an intermediate compatibility stage required by the official v8 upgrade path. The migration must continue through the v8 compatibility flags and finish on React Router v8 + React 19; stopping at v7 does not satisfy the project target.

The final target remains **React Router 8 + React 19.2.7+**. React Router 7 remains only the documented migration bridge.


## 9. ERP + BPMN architecture and future data transformation

The framework migration is also the architectural preparation workstream for Wapsell's ERP and first-party BPMN 2.0.2 platform direction. See [UPGRADE-ERP-BPMN-DATA-INTEGRATION.md](./UPGRADE-ERP-BPMN-DATA-INTEGRATION.md) for the integrated target, data ownership constraints, migration planes and later implementation gates.

Mandatory constraints:

- Keep the current Stage A–E framework sequence and its acceptance gates unchanged.
- The current framework PRs remain frontend-runtime changes. Do not introduce Prisma schema/migration, data backfill, NestJS DTO/API, auth/session, tenant authorization, transaction, Socket.IO or Kafka contract changes into those PRs.
- Use the framework work to preserve and verify the Customer, Business Operations and Platform Admin boundaries, server-established Business Context, API contracts, SSR and PWA behavior.
- Design ERP domain ownership and BPMN integration against NestJS public application capabilities. The React Router application is the designer/operations UI; it is not the BPMN execution runtime or persistence authority.
- Treat the physical Empresa/Business, User/Membership and process-engine data transformations as separate, explicitly approved workstreams after their ownership maps, migration specifications, reconciliation tests and rollback plans are complete.
- No destructive rename or blind `empresaId` → `businessId` replacement. The Prisma schema contains mixed legacy/new Business ownership fields; map models and foreign keys individually.
- The first production Business and its sales, orders, payments, inventory, purchasing, cash and audit history must remain intact throughout any later migration.
- AI-assisted BPMN-to-code generation is a later product stage. Generated code, contracts and migrations require tests, review and explicit approval before merge or deployment.

This section records architectural integration and does not authorize database changes or expand the current framework PR's implementation scope.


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
