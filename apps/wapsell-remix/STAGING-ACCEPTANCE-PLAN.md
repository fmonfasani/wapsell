# Staging acceptance plan — React 19 / React Router 8

## Purpose and acceptance target

Prove that the exact React 19 / React Router 8 candidate is a like-for-like
technical replacement for the production application. The candidate must
preserve the production application's existing features, route behavior,
authentication/session behavior, API contracts, historical records and
persisted state. The only intended change in this migration is the web
framework/runtime upgrade.

This is a regression and parity exercise for the framework upgrade, not a
re-certification of Wapsell business rules, financial calculations, operational
policies or domain workflows. Existing journeys are exercised only to detect
regressions introduced by React 19, React Router 8, Vite, SSR, routing,
hydration, asset delivery or deployment/runtime changes.

The production environment remains untouched until a separate, explicit
cutover authorization.

## Current evidence and known gap

- Every result must identify the exact candidate Git SHA. Evidence from another
  SHA is not reusable.
- B4 verifies API unit/integration behavior against ephemeral PostgreSQL
  databases in shadow and enforce authorization modes; it does not reproduce
  the production dataset.
- Frontend CI runs unit tests, build and framework transport tests with a mock
  API; it does not prove parity against production data.
- The manual staging browser workflow provides a real-browser gate, but the
  currently implemented S1 tests cover only public login/recovery/registration
  navigation.
- The candidate frontend container currently uses the existing staging API.
  The existing staging database is not established as a point-in-time copy of
  production, so current browser results do not prove production-data parity.
- Legacy auth/dashboard/products E2E tests contain stale routes, selectors or
  credentials and are not accepted until reconciled with the current app.

## Execution stages

### S0 — Candidate identity and production-equivalent staging snapshot

Required before parity testing:

1. Freeze the candidate full Git SHA.
2. Build web and API images from the exact SHA; apply
   `org.opencontainers.image.revision=<full-sha>` to both.
3. Deploy only into the isolated staging environment.
4. Record image digests, Node version, container names, ports, health state,
   and database/storage identities.
5. Create a point-in-time, transactionally consistent backup of the
   production PostgreSQL database and restore it into a separate staging
   database. Staging must never connect to the live production database.
6. Preserve the production snapshot's schema, migration history, roles/RLS
   behavior, sequences, extensions and historical rows. Verify restore
   integrity with table/row counts and representative historical date ranges.
7. Identify and, where required for parity, snapshot associated persistent
   files/object storage (including dossier/document storage) consistently with
   the database snapshot.
8. Keep staging network-isolated from production. Use non-production OAuth,
   email, payment, webhook, push and other outbound integration credentials;
   disable outbound side effects that could contact real customers or providers.
9. Restrict access to the production-derived staging data, encrypt backup
   transfer/storage, avoid printing PII/secrets in logs, and define retention
   and secure deletion for the snapshot.
10. Record a known-good rollback image/digest and a restorable staging snapshot.

**Safety gate:** no production database writes, no shared live database, no
production container replacement and no production deployment. A production
snapshot/restore is a protected-data operation and must be run only through an
approved, auditable backup/restore procedure. Never improvise a raw copy or
expose database credentials in commands/logs.

**Identity gate:** fail closed if either image revision differs from the
candidate SHA or if staging's database is not the approved restored snapshot.

### S1 — Public browser smoke (implemented first slice)

Run `playwright.staging.config.ts` against the isolated staging candidate.

- Login route returns HTTP 200 and renders its SSR heading.
- Password recovery deep link returns HTTP 200 and survives reload.
- Login → recovery → login → registration client navigation works.

These checks are read-only. They do not authenticate or mutate business data.

### S2 — Authentication and session regression

Using existing production-equivalent records in the isolated snapshot, plus
dedicated test identities where needed, verify only that the framework upgrade
has not changed existing behavior:

- Existing sign-in page, redirects, session cookie and protected-route SSR.
- Invalid/expired session handling and logout navigation.
- MFA/OAuth pages and callback routing where a safe provider sandbox exists.
- Existing role-specific routes render and resolve without route/hydration errors.

Do not re-define or re-audit authentication policy. Do not use real production
credentials in CI.

### S3 — Existing application route and data parity

Use read-only journeys against the restored snapshot to compare the upgraded
candidate with the production baseline:

- Existing business panel and customer/storefront route families render.
- Existing catalog, inventory, sales, orders, cash, purchases, reports and
  customer-history pages load their existing records.
- Search, filters, pagination, detail pages and deep links retain route and
  loader behavior.
- Historical records remain visible with the same identifiers and timestamps.
- No route returns an unexpected 404/500, hydration error or serialization
  failure.

These are framework/data-rendering regression checks, not validation of
business calculations, policy decisions or transaction correctness.

### S4 — Mutating regression checks (only if needed)

Prefer read-only coverage. If a write is essential to verify a changed
framework path, use a dedicated disposable tenant/identity in the isolated
snapshot, tag all created records with a run ID, and restore the snapshot or
clean up deterministically afterward. Never use real payment credentials,
send customer notifications, trigger real refunds, or mutate production data.

### S5 — Realtime, files and persistent assets

Verify that the upgraded frontend can still establish existing realtime
connections and load/download existing authorized files where those paths are
affected by the framework/runtime change. Do not certify business semantics.
Keep storage isolated from production; use a consistent copy when historical
files are needed for parity.

### S6 — Cross-browser and responsive regression

Run the framework route-discovery/Single Fetch suite in Chromium, Firefox and
WebKit. Add representative production-route checks for SSR, hydration,
deep-link refresh, trailing slashes, redirects, CSS/assets, manifests and
service-worker behavior. Record browser versions and exact SHA.

### S7 — Production artifact and runtime parity

- Build the exact production Docker artifacts from the candidate SHA.
- Verify Node/runtime version, non-root execution, port binding, SSR startup,
  static asset delivery and health checks.
- Verify frontend-to-API connectivity using the isolated staging API and
  production-equivalent schema/snapshot.
- Confirm the API contracts, Prisma schema/migrations and business code were
  not changed by the framework-only migration unless a separately approved
  change explicitly requires it.

### S8 — Evidence, rollback and release decision

- Store exact SHA, image digests/revision labels, snapshot identifier,
  restore-integrity evidence, browser/version, test counts, reports and
  redacted logs.
- Verify staging snapshot restore and candidate rollback in staging only.
- Review dependency/security results and the final diff.
- Keep production deployment manual and separately authorized.

## Test data and isolation contract

- The staging database is a restored copy of a production snapshot, never the
  live production database.
- Snapshot timing, backup ID, restore time, schema/migration state and
  integrity checks are recorded without exposing PII.
- Production-derived data remains access-restricted and encrypted at rest and
  in transit; retention and deletion are explicit.
- External integrations use sandbox/test credentials or are disabled.
- Any write test uses disposable identities/tenants and deterministic cleanup.
- No test targets production URLs, production databases, production queues,
  production storage or live payment/email/push providers.

## Evidence required per run

Store in the GitHub Actions run/artifacts:

- candidate SHA and workflow run URL;
- web/API image digests and revision labels;
- staging environment identifier and snapshot/restore identifier;
- database schema/migration identity and integrity-check summary;
- browser/version and test counts;
- Playwright HTML/JUnit reports and failure traces;
- route/response summaries with credentials and PII redacted;
- container health and relevant redacted logs;
- known exclusions and approved exceptions.

## Release decision

The framework upgrade is accepted only when the exact candidate SHA passes
its technical gates and production-parity regression checks against the
isolated restored snapshot. A skipped test is not a pass. A test against an
old staging image or a non-equivalent dataset is not evidence of parity.
Production deployment remains excluded until separate Owner authorization,
backup/rollback confirmation and a release window.
