# ADR-001 — Migrate Wapsell web to React 19 and React Router 8 Framework Mode

- Status: Accepted as target direction; implementation pending.
- Date: 2026-12-06
- Scope: `apps/wapsell-remix` only.

## Context

The Wapsell web application currently runs Remix 2.17.5 with React 18.3.1 and React Router 6.30.4 resolved in the lockfile. It uses the Classic Remix compiler and does not configure Vite as its application bundler. The repository has 118 route modules across business, customer, platform, authentication, API/resource and public route families. The root route owns SSR document composition, dynamic business/customer manifests, CSS URL imports and production service-worker registration.

A direct major-version jump would combine compiler, router, React and runtime behavior changes, making regressions difficult to isolate. The application also has authentication/session, tenant isolation, realtime, Kafka, uploads, streaming, checkout and PWA behaviors that must remain stable.

## Decision

Adopt React 19 and React Router 8 Framework Mode as the final target, using the incremental migration sequence:

1. Classic Remix → Remix Vite while remaining on Remix v2.
2. Adopt Remix v2 future flags individually after targeted audits.
3. Migrate Remix v2 → React Router v7 Framework Mode.
4. Adopt React Router v8 compatibility flags while still on v7.
5. Upgrade to React Router v8 and React 19.2.7+.

Use Vite 7+ and Node 22.22+. Keep TypeScript target ES2022. Pin compatible versions through npm and commit the generated lockfile.

## Reasons

- Reduces migration risk by separating bundler conversion from router and React major upgrades.
- Provides intermediate, independently testable rollback points.
- Aligns the final runtime with the supported React Router v8 Framework Mode requirements.
- Preserves the ability to compare behavior at each stage.
- Avoids an unsupported direct jump from the Classic Remix compiler baseline.

## Constraints and non-goals

This ADR does not authorize:
- production deployment or infrastructure changes;
- database/Prisma schema or migration changes;
- NestJS API/DTO/status/serialization changes;
- auth, session, authorization, tenant isolation or MFA semantic changes;
- Socket.IO/WebSocket or Kafka contract changes;
- React Native upgrades;
- business-feature redesign or route restructuring;
- opportunistic dependency remediation unrelated to the migration.

## Consequences

### Positive
- Clear staged path and acceptance criteria.
- Framework changes remain isolated from business functionality.
- Each stage can be reviewed and reverted independently.

### Costs and risks
- Temporary intermediate dependencies and future flags.
- Additional regression work for route matching, sessions, streaming, middleware and PWA.
- Some APIs and route metadata may require source changes during v7/v8 transition.
- Docker production output and server startup must be adapted and tested.

## Rejected alternatives

### Direct Classic Remix → React Router 8
Rejected because it collapses compiler, router, React and runtime changes into one high-risk step and skips the documented incremental compatibility path.

### Stop at Remix Vite / Remix v2
Rejected as the final target because it does not achieve the approved React 19 / React Router 8 destination. It is accepted only as the first migration stage.

### Upgrade React 19 before the framework bridge
Rejected because React version compatibility must follow the React Router v7/v8 transition requirements, not be treated as an isolated dependency bump.

## Revisit conditions

Revisit this ADR only if official React Router migration requirements materially change, a critical dependency is incompatible with the target, or an explicit product/architecture decision changes the target. Any change to protected invariants requires a separate decision record.

## Implementation status

Stage A has been implemented on the migration branch: Remix 2.17.5 now uses its Vite compiler with Vite 6.4.6; React remains 18.3.1 and React Router remains 6.30.4. The candidate has passed local typecheck, lint, unit tests, Vite production build and HTTP smoke checks. Docker and GitHub CI evidence remain pending. The final target remains React Router 8 + React 19.2.7+.
