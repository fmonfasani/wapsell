# Stage B — `v3_singleFetch` migration audit

## Candidate scope

- Base: `main` after PR #13 merge (`b89f292150d4e51163fb13ed9dd90520c8d93bcd`).
- Candidate branch: `migration/react-router-v7-bridge-single-fetch-20261206`.
- Scope: enable Remix v2 Single Fetch as an isolated future flag, verify client-side loader navigation, and preserve external resource-route behavior.
- This is a compatibility bridge toward React Router v8. React Router v7 is not the target; it is the official intermediate migration stage required to adopt and validate v8 behavior before moving to v8.

## Static source inventory

Reviewed the 118 route modules under `app/routes` and the Remix server/runtime configuration.

- 56 route modules import the `json` helper from `@remix-run/node`. These response wrappers are intentionally retained in this first opt-in; Remix v2 supports them while Single Fetch is enabled. They must be migrated incrementally before the next major version.
- No `defer()` calls were found in the route modules.
- No `clientLoader` exports were found. The special Single Fetch split-request behavior for `clientLoader` therefore does not currently apply.
- No route-level `headers` exports were found. Custom response headers were identified in seven route modules: `app/routes/$lang.auth.activar-mfa.tsx` (MFA `Set-Cookie`), `_business.panel.mensajes_.anteriores.tsx`, `_business.panel.mensajes_.avisos.tsx`, `_business.panel.mensajes_.no-leidos.tsx`, `_customer.explorar_.sugerencias.tsx`, `_customer.tienda_.$slug_.chat_.avisos.tsx`, and `_customer.tienda_.$slug_.envio.tsx` (private/no-store cache policy). Preserve these headers and add explicit merge/contract tests before the v7 Framework Mode transition.
- `app/routes/api.health.ts` is an externally consumed JSON health resource. The production container smoke now validates both HTTP success and the JSON body (`status: "ok"`).
- `app/routes/api.stream.ts` returns a native `Response` with an SSE stream and explicit content/cache/connection headers. It remains a resource route and must retain its streaming contract.
- The app has no custom `entry.server.tsx` or `entry.client.tsx`; production uses `remix-serve`. There is no custom `installGlobals()` fetch polyfill to replace. The package engine requires Node `>=22.22.0`, satisfying Single Fetch's native Fetch requirement.
- Existing `clientAction` implementations remain in place; no client-side loader is present.

## Behavior-sensitive areas

Single Fetch changes the transport for client-side loader requests and changes revalidation defaults:

1. GET navigations revalidate loaders by default rather than relying on the previous opt-in behavior.
2. Revalidation after action responses with 4xx/5xx status is opt-in.
3. The route `headers` export participates in both document and data requests.
4. Response headers/status must be preserved when multiple loaders/actions contribute to one data response.
5. External requests to resource routes must remain ordinary HTTP responses; internal Remix data requests may use the Single Fetch streaming format.

The application has three route-level `shouldRevalidate` implementations, all inspected:

- `app/routes/$lang.auth.activar-mfa.tsx`: suppresses revalidation only after a successful MFA action returns recovery `codes`, preserving the session-backed QR/recovery-code flow. Validation/API error results fall through to the framework default.
- `app/routes/_customer.tienda_.$slug.tsx`: suppresses revalidation for the successful `sync` cart action; order actions use the default. Invalid cart/checkout inputs return 4xx before order placement, and successful order placement returns a 2xx result.
- `app/routes/_customer.tienda_.$slug_.envio.tsx`: always suppresses loader revalidation because the delivery quote is derived from the request's latitude/longitude and is loaded explicitly by the fetcher.

The reviewed 4xx branches are validation failures or failed API operations; no local follow-on mutation occurs after those branches. Single Fetch's 4xx/5xx no-revalidation default is therefore consistent with these inspected paths. Keep regression coverage for MFA activation, cart synchronization, checkout and delivery quotes in the v7 bridge matrix; do not generalize this finding to uninspected future routes.

## Implementation in this candidate

- Enable `v3_singleFetch: true` in the Remix Vite plugin.
- Add the official `@remix-run/server-runtime` `Future` type augmentation so `useLoaderData`/`useActionData` infer Single Fetch types.
- Add a Chromium E2E test that performs client navigation to a loader-backed auth route, asserts a `.data` request is used, and verifies the loader value reaches the page.
- Extend the migration quality workflow to run both lazy route discovery and Single Fetch browser tests.
- Strengthen the production container smoke to parse the external `/api/health` JSON body.

## Deliberately deferred work

- Do not mass-rewrite all `json()` calls in this flag-enabling change. Remix v2 keeps `json()`/`defer()` available under Single Fetch; route-by-route conversion is safer and easier to validate.
- Convert plain JSON returns to naked objects incrementally.
- Convert custom status/header responses to the `data()` utility and add/verify route header merging where required.
- The three existing `shouldRevalidate` implementations and the reviewed 4xx/5xx action branches were inspected. Preserve the targeted MFA, cart/order and delivery-quote regression coverage as the route tree evolves.
- Preserve the SSE resource route as a native `Response`.
- Do not enable `v3_routeConfig` as part of this change. Route-config adoption is a separate migration step because it changes route discovery conventions across 118 existing route modules.

## Validation result

<badge>Exact-head CI passed</badge>

- Candidate SHA: `1beb60a375326501b2d22a0c375630d441df0222`.
- 30 GitHub check runs were reported; every required check completed successfully. Expected conditional/skipped jobs remain skipped.
- Remix quality workflow passed typecheck, lint, Vitest, production build, focused Chromium lazy-discovery and Single Fetch E2E, Docker image build and production-container health smoke.
- Jest, API lint/typecheck, B3 tenant isolation and all six B4 enforce/shadow shards plus both aggregate API verification jobs passed.
- SonarCloud Quality Gate passed with 0 new issues, 0 accepted issues and 0 security hotspots.
- Push workflows F0 Baseline, Remix Quality and B4 Verification Infrastructure also passed on this SHA.
- No API, authentication, cookie, PWA, SSE, database, tenant, realtime or Kafka contract changes were introduced.

## Remaining before the v7 Framework Mode bridge

- Add explicit multi-loader `headers` merge tests for the seven routes listed above, including the MFA `Set-Cookie` case.
- Migrate response status/header patterns to `data()` where required and preserve resource-route external HTTP contracts.
- Migrate `json()` wrappers incrementally; do not combine this with the flag-enablement change.

## Official migration references

- https://v2.remix.run/docs/start/future-flags/#v3_singleFetch
- https://v2.remix.run/docs/guides/single-fetch/
- https://reactrouter.com/upgrading/v7

