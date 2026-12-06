# Stage B — v3_relativeSplatPath audit

- Base: `main` at merge commit `d2f89ea1acf152ab268004bd97453bb796418645` (Stage B fetcher persistence).
- Candidate branch: `migration/react19-rr8-stage-b-relative-splat-20261206`.
- Scope: all route modules under `apps/wapsell-remix/app/routes` and the Remix Vite future-flag configuration.
- Status: static source audit completed; flag enabled in this candidate; exact-head CI and runtime regression validation pending.

## Official behavior

The flag changes how relative paths resolve inside multi-segment splat routes such as `dashboard/*`. Under the new behavior, the matched base path is retained when resolving relative links/navigation; code relying on the previous splat-relative resolution may need an additional `../` segment or a route-layout split.

References:
- https://v2.remix.run/docs/start/future-flags/#v3_relativeSplatPath
- https://v2.remix.run/docs/start/changelog/#v2-15-0
- https://reactrouter.com/6.21.0/start/ changelog (splat path resolution behavior)

## Source inventory and findings

The route tree contains one multi-segment splat route:

- `app/routes/$lang.dashboard.$.tsx`

It is a legacy compatibility loader for the former `/:lang/dashboard/*` URL space. The loader extracts the splat parameter, strips leading slashes, and issues an absolute server redirect to `/panel` (preserving the remaining path and query string).

The route module:
- does not render a component;
- does not import or use `Link`, `NavLink`, `Form`, `useNavigate`, `useSubmit`, or `useResolvedPath`;
- does not build relative destinations;
- does not contain descendant UI beneath the splat route.

No other route module in the 118-file route inventory uses a multi-segment splat route convention.

## Compatibility assessment

The identified splat route uses an absolute redirect from a server loader, not relative client-side path resolution. The behavior changed by this flag therefore has no identified call site in the current route implementation.

The legacy URL contract must remain unchanged:
- `/:lang/dashboard` redirects to `/panel`;
- `/:lang/dashboard/<nested-path>` redirects to `/panel/<nested-path>`;
- the original query string is preserved;
- redirect status remains permanent (301).

## Required validation before merge

1. Exact-head Remix quality workflow: typecheck, lint, unit tests, production build, Docker image build and production smoke.
2. F0 baseline, Jest, lint/typecheck, B3 tenant isolation and B4 verification.
3. HTTP regression checks for the legacy redirects above, including nested paths and query-string preservation.
4. Confirm no route matching regressions for localized dashboard paths or the canonical `/panel` routes.
5. Browser E2E is not claimed unless the relevant tests run against a valid integration fixture/environment.

No API, database, authentication, messaging, PWA, service-worker or production deployment changes are included.
