# Stage B — v3_lazyRouteDiscovery audit

- Base: `main` at `4659865188f877c4d61193dd44aeaad8245c7396`.
- Candidate branch: `migration/react19-rr8-stage-b-lazy-route-discovery-20261206`.
- Scope: Remix v2 file-based route discovery, browser navigation, direct deep links, Vite configuration and service-worker interaction.
- Status: static audit complete; focused Chromium regression tests added; exact-head CI pending.

## Official behavior

With `v3_lazyRouteDiscovery`, Remix no longer sends the complete route manifest to the browser on the initial document response. The manifest initially contains the server-rendered routes; remaining route metadata is discovered as the user navigates to routes not yet known by the client. The flag is enabled in the Remix Vite plugin's `future` option.

The official migration guide states that application code normally does not need changes. The optional `Link discover` API can be used when a link should not eagerly trigger route discovery; this application has no identified need to disable discovery for its current links.

References:
- https://v2.remix.run/docs/start/future-flags/#v3_lazyRouteDiscovery
- https://v2.remix.run/docs/guides/api-development-strategy/

## Source inventory and findings

- The app uses Remix file-based routing under `app/routes`; the current source tree contains 118 route modules.
- No `app/routes.ts` route-config file or custom route-manifest implementation is present. The Remix Vite plugin remains responsible for generating the route manifest.
- `app/root.tsx` uses the standard Remix `Scripts`, `Links`, `Meta` and `Outlet` document components. It does not inject, transform, persist or cache the route manifest.
- The app's internal navigation uses Remix `Link`/forms and normal route navigation. No custom route-discovery client or manifest preloader was found in the inspected route/root setup.
- The only multi-segment splat route was already assessed in `RELATIVE-SPLAT-PATH-AUDIT.md`; its absolute server redirect is covered by `tests/legacy-dashboard-redirect.test.ts`.
- `public/sw.js` sends navigations to the network and only caches static build files/icons/brand assets. It does not cache HTML, API responses or route-manifest requests, and therefore does not pin an obsolete route manifest across deploys.
- The Vite configuration has no custom `routeDiscovery` options. The new flag is an isolated opt-in; the previously merged `v3_fetcherPersist`, `v3_relativeSplatPath` and `v3_throwAbortReason` settings remain unchanged.

## Focused browser regression

Added `tests/e2e/route-discovery.spec.ts` with public, backend-independent routes:

1. Load `/es/auth/login`, follow its Remix link to `/es/auth/recuperar` (a route not rendered in the initial document), verify the recovery page renders, then navigate back to login. This exercises client-side discovery of a route outside the initial server-rendered route set.
2. Request `/es/auth/recuperar` directly, verify HTTP 200 and the expected page, then reload and verify the deep link remains functional.

The migration quality workflow installs Chromium and runs only this focused spec with an ephemeral `SESSION_SECRET` and a non-routable test API base URL. The spec does not submit credentials, call the backend, mutate data or require test users.

## Compatibility assessment

The flag changes when route metadata is sent to the browser, not the route matching rules, server loaders/actions, URL structure or API contracts. The audit found no custom manifest consumer or service-worker behavior that conflicts with lazy discovery.

The required behavior is covered by the focused browser test, while the full existing Playwright suite remains excluded: its current specs contain stale routes, English labels and hard-coded credentials that do not match the current app. Do not claim the broader E2E suite passed from this targeted test.

## Required validation before merge

1. Exact-head Remix quality workflow: typecheck, lint, unit tests, production build, focused Chromium route-discovery E2E, Docker image build and production container health smoke.
2. F0 baseline, Jest, lint/typecheck, Sonar, B3 tenant isolation and B4 verification.
3. Confirm the exact PR head SHA is green.
4. Keep full multi-browser business E2E explicitly not run until its fixtures/routes/credentials are repaired in a separate scoped task.

No backend, API, database, authentication, messaging, PWA, service-worker, infrastructure or production deployment changes are included.
