# Stage B — `v3_singleFetch` migration audit

## Candidate scope

- Base: `main` after PR #15 merge.
- Candidate branch: `migration/single-fetch-native-health-response-20261206`.
- Scope: continue the incremental Remix v2 Single Fetch compatibility work while preserving external resource-route behavior.
- This is a compatibility bridge toward React Router v8. React Router v7 is not the target; it is the official intermediate migration stage required to adopt and validate v8 behavior before moving to v8.

## Static source inventory

Reviewed the 118 route modules under `app/routes` and the Remix server/runtime configuration.

- 52 route modules import the `json` helper from `@remix-run/node` after the health resource, platform adoption, platform activity and platform audit conversions. The remaining wrappers must be migrated incrementally before the next major version.
- No `defer()` calls were found in the route modules.
- No `clientLoader` exports were found. The special Single Fetch split-request behavior for `clientLoader` therefore does not currently apply.
- No route-level `headers` exports were found. Custom response headers were identified in seven route modules: `app/routes/$lang.auth.activar-mfa.tsx` (MFA `Set-Cookie`), `_business.panel.mensajes_.anteriores.tsx`, `_business.panel.mensajes_.avisos.tsx`, `_business.panel.mensajes_.no-leidos.tsx`, `_customer.explorar_.sugerencias.tsx`, `_customer.tienda_.$slug_.chat_.avisos.tsx`, and `_customer.tienda_.$slug_.envio.tsx` (private/no-store cache policy). Preserve these headers and add explicit merge/contract tests before the v7 Framework Mode transition.
- `app/routes/api.health.ts` now returns an explicit native `Response.json(...)` for external health probes instead of a Remix `json()` wrapper. A focused unit test verifies HTTP 200, JSON content type, the `status: "ok"` payload and a parseable timestamp. The production container smoke also validates the external JSON body.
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

## Implemented incremental conversions

- The external health resource route returns a native `Response.json()`, preserving its HTTP resource semantics and payload; `tests/health-resource-route.test.ts` covers status, content type, payload status and timestamp validity.
- The read-only platform adoption loader (`app/routes/_platform.$lang.platform-admin.uso.tsx`) returns its report as plain data instead of a Remix `json()` wrapper. It has no custom status, headers, cookies or action branch; `tests/platform.test.ts` verifies the report shape and API request.
- The read-only platform activity loader (`app/routes/_platform.$lang.platform-admin.actividad.tsx`) returns `{ meses, months }` as plain data instead of a Remix `json()` wrapper. It preserves the 6/12-month query selection and upstream request; `tests/platform.test.ts` verifies the returned data and API URL.
- The read-only platform audit loader (`app/routes/_platform.$lang.platform-admin.auditoria.tsx`) returns `{ audit }` as plain data instead of a Remix `json()` wrapper. It preserves authentication, page normalization, and the upstream `/audit?page=...` request; `tests/platform.test.ts` verifies the data shape and API URL.
- The remaining `json()` wrappers are intentionally not mass-rewritten. Each route family requires classification of plain data returns versus status/header/cookie-sensitive responses.

## Remaining Stage B work

- Continue converting plain data loaders/actions incrementally, preserving explicit `Response` values for externally consumed resource routes.
- Convert custom status/header responses to the `data()` utility where supported and preserve route header merging.
- Retain targeted regression coverage for MFA activation, cart sync/order, delivery quotes, messaging headers and SSE.
- Review all action 4xx/5xx revalidation paths before the v7 Framework Mode transition.
- `v3_routeConfig` remains a separate route-convention migration. Preserve the 118 file-based route modules through an explicit route-config adapter rather than opportunistic route renaming.

## Exit criteria for Stage B

- Exact-head typecheck, lint, unit tests and production build pass.
- Focused Chromium Single Fetch and lazy route discovery tests pass.
- Production Docker build and health smoke pass, including JSON response validation.
- B3/B4, Sonar and all other required PR checks pass on the exact PR head SHA.
- No API, authentication, cookie, PWA, SSE, database, tenant, realtime or Kafka contract changes.

## Official migration references

- https://v2.remix.run/docs/start/future-flags/#v3_singleFetch
- https://v2.remix.run/docs/guides/single-fetch/
- https://reactrouter.com/upgrading/v7
