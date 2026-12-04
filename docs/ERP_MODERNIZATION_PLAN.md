# Wapsell ERP — Modernization Track

**Status:** Bootstrap / discovery  
**Date:** 2026-12-04  
**Target branch:** `migration/rr8-react19-pwa`  
**Source of functional truth:** `fmonfasani/otrarondamas`  
**Repository:** `fmonfasani/wapsell`

## Objective

Prepare Wapsell as the modernization track for the Otra Ronda Más ERP, while the existing `otrarondamas` repository continues its functional development and stabilization.

This is a staged migration, not a big-bang rewrite. The current `wapsell/main` is preserved and remains untouched during this track.

## Repository findings

The current Wapsell `main` is an existing real-estate sales agent application:
- Next.js 14 / React 18 / TypeScript frontend.
- FastAPI backend and SQLite database.
- Existing Docker and GitHub Actions deployment configuration.
- Production references to `wapsell.com` and a Hetzner host.

It is not the Otra Ronda Más ERP codebase. Replacing its default branch or reusing its deployment pipeline without isolating production would risk disrupting an unrelated live application.

## Target architecture

### Frontend
- React Router 8, Framework Mode, subject to dependency and migration compatibility verification.
- React 19.
- TypeScript.
- Vite 7 or newer compatible version.
- Existing Wapsell visual language retained where applicable; ERP workflows and information architecture come from Otra Ronda Más.
- PWA with a service worker and explicit cache policies.
- IndexedDB for read-only offline access to previously consulted and explicitly approved records.
- Android Trusted Web Activity (TWA), packaged only after the PWA origin, manifest, and Digital Asset Links are stable.

### Backend and data
- Reuse the existing Otra Ronda Más API, authorization model, business rules, and PostgreSQL database.
- Do not create a second source of truth for ERP data.
- No offline writes, queued commercial transactions, or offline payment/order submission.
- All mutations require a live connection and server-side authorization.

### Offline data policy
- Cache only data the authenticated user has previously consulted, within approved scopes.
- Display synchronization timestamp and stale-data status.
- Scope local records by tenant and user.
- Clear user-scoped cached data on logout, tenant switch, or account switch.
- Apply explicit TTL and schema versioning.
- Never cache credentials, access tokens, or sensitive responses indiscriminately.
- Treat IndexedDB as browser storage, not a secure vault.

## Migration principles

1. Keep `otrarondamas/main` as the functional source of truth during migration.
2. Keep `wapsell/main` unchanged until a separately reviewed cutover decision.
3. Work only on `migration/rr8-react19-pwa` and short-lived feature branches.
4. Preserve existing repository history and deployment assets.
5. Do not copy secrets, production databases, environment files, or unrelated real-estate product code.
6. Inventory source modules, API contracts, auth/session behavior, permissions, and design tokens before moving application code.
7. Migrate by vertical slice; each slice must build, pass tests, and use the existing API contract.
8. Do not change production domains, Hetzner deployment, DNS, or GitHub secrets as part of this bootstrap.

## Delivery phases

### Phase 0 — Repository isolation and discovery
- [x] Preserve the current Wapsell `main` in an archive branch.
- [x] Create an isolated modernization branch.
- [x] Record current repository and deployment boundaries.
- [ ] Inventory Otra Ronda Más frontend, backend contracts, authentication, roles, and test suites.
- [ ] Identify reusable UI components and design tokens.
- [ ] Establish baseline build, lint, typecheck, unit, and E2E results.

### Phase 1 — Target frontend foundation
- [ ] Create the React Router Framework Mode + React 19 + TypeScript + Vite application.
- [ ] Configure linting, formatting, type generation, tests, and CI.
- [ ] Add environment validation and API client boundaries.
- [ ] Implement authentication/session integration against the existing ERP API.
- [ ] Establish responsive ERP shell and navigation.

### Phase 2 — ERP vertical slices
- [ ] Migrate modules incrementally, starting with authenticated shell and read-only dashboard.
- [ ] Add forms and mutations only through online API calls.
- [ ] Validate tenant isolation, role permissions, and API error handling.
- [ ] Run regression and accessibility tests per slice.

### Phase 3 — PWA and offline read access
- [ ] Add manifest, icons, installability, and service worker.
- [ ] Define route/resource-specific cache strategies.
- [ ] Implement approved IndexedDB repositories, TTL, tenant scoping, and invalidation.
- [ ] Verify no write requests are queued or replayed offline.
- [ ] Test offline behavior and stale-data UX on real devices.

### Phase 4 — Android TWA
- [ ] Stabilize production HTTPS origin and PWA manifest.
- [ ] Configure Android package identity and signing.
- [ ] Publish and verify Digital Asset Links.
- [ ] Build and test Android App Bundle.
- [ ] Validate Play Console requirements and device behavior.

### Phase 5 — Cutover
- [ ] Complete security, performance, accessibility, and regression gates.
- [ ] Validate production deployment independently from the current Wapsell service.
- [ ] Approve domain/routing and deployment changes explicitly.
- [ ] Keep rollback path to the prior application.

## Immediate next work

The next engineering task is a source-of-truth inventory of `otrarondamas` and an implementation baseline for the new frontend. No production code or deployment configuration is replaced in this bootstrap commit.
