# Staging acceptance plan — React 19 / React Router 8

## Purpose

Prove that the exact React 19 / React Router 8 candidate works as an integrated
Wapsell system. A green build or framework-only Playwright suite is necessary,
but is not business acceptance.

This plan is additive to `UPGRADE-VALIDATION-MATRIX.md`. It does not replace
B3/B4, dependency/security checks, Docker validation, or the existing framework
compatibility suite.

## Current evidence and known gap

- Main candidate is identified separately for every CI run; evidence from a
  different SHA must not be carried forward.
- B4 runs API unit and integration suites against ephemeral PostgreSQL databases
  in both shadow and enforce authorization modes.
- The frontend quality workflow runs Vitest, build, and Playwright framework
  transport tests using the mock API.
- The current Playwright config starts `tests/e2e/mock-api-server.mjs`; these
  tests do not establish end-to-end behavior against the real API and database.
- Existing legacy auth/dashboard/products E2E files contain fixed credentials
  and old route assumptions. They are not accepted as staging evidence until
  fixtures and selectors are reconciled.
- `playwright.staging.config.ts` and `tests/staging/public-smoke.spec.ts`
  provide the first real-deployment, read-only browser gate. The manual
  `Staging real-browser smoke` workflow requires both running staging images
  to declare the exact candidate SHA as
  `org.opencontainers.image.revision`.

## Execution stages

### S0 — Candidate and environment identity

Required before any browser test:

1. Freeze the candidate full Git SHA.
2. Build web and API images from that exact SHA.
3. Apply `org.opencontainers.image.revision=<full-sha>` to both images.
4. Deploy only to the isolated staging environment.
5. Record image digests, Node version, container names, ports, health state,
   and staging database identity.
6. Confirm staging is not sharing production DBs, volumes, credentials, queues,
   or storage.
7. Confirm a rollback image/digest exists.

**Gate:** fail closed if either image revision differs from the candidate SHA.
Never infer provenance from image tags or timestamps.

### S1 — Public browser smoke (implemented first slice)

Run `npx playwright test --config=playwright.staging.config.ts` against
staging via the SSH tunnel.

- Login route returns HTTP 200 and renders its SSR heading.
- Password recovery deep link returns HTTP 200 and survives reload.
- Login → recovery → login → registration client navigation works.

These checks are read-only. They do not authenticate or mutate business data.

### S2 — Authentication and tenant isolation

Add dedicated seeded staging identities; never reuse production users.

- Valid login creates the expected session and redirects to the correct panel.
- Invalid credentials are rejected without leaking account existence.
- Logout invalidates the session; protected routes reject subsequent requests.
- Expired/invalid session and CSRF/state failures are handled safely.
- MFA enrollment/challenge/recovery, when enabled for the fixture, preserve
  the configured policy.
- OAuth callback/state/account-linking tests use dedicated provider test
  credentials or a controlled identity-provider sandbox.
- Owner and staff roles receive only their authorized capabilities.
- Business A cannot read, mutate, export, or infer Business B resources by
  changing IDs, slugs, query parameters, or request bodies.

**Assertions:** browser state, HTTP status/body, cookie attributes, and
independent database ownership checks. Never assert authorization only from
hidden UI controls.

### S3 — Catalog and inventory

Using a disposable tenant and uniquely tagged fixtures:

- List/search/filter product; open detail.
- Create, edit, archive/delete according to the actual domain rules.
- Update stock and verify the persisted quantity.
- Reject negative, malformed, and unauthorized stock changes.
- Verify concurrent updates do not silently overwrite or double-apply stock.
- Confirm tenant boundaries for every read and write.

### S4 — Order, sale, checkout, and payment

- Create an order from a known product/quantity/price fixture.
- Validate server-calculated totals; do not trust client totals.
- Verify stock reservation/decrement occurs according to the domain lifecycle.
- Execute the supported payment test/sandbox path.
- Validate callback signature/state and idempotency.
- Replay the same callback and confirm no duplicate payment, order transition,
  or stock decrement.
- Verify failed, cancelled, pending, and successful payment states.
- Confirm order, payment, and inventory records remain mutually consistent.

Never call a real payment provider with a live credential or real funds from
this staging suite.

### S5 — Cash, returns, deliveries

- Open/close cash session where applicable.
- Record a sale and verify cash ledger totals.
- Execute return/refund and verify order, payment, inventory, and cash effects.
- Exercise delivery status transitions and invalid transition rejection.
- Verify repeated requests are idempotent where the contract requires it.

### S6 — Customer storefront and account

- Resolve store by slug and load direct product deep links.
- Verify customer registration/login and session lifecycle.
- Read/update profile and addresses.
- Read purchase history with tenant/customer authorization.
- Verify responsive layout and route reloads for customer-facing pages.

### S7 — Messaging, realtime, and files

- Load conversation history and send a message.
- Verify unread/read state and attachment authorization.
- Connect, authenticate, disconnect, reconnect, and validate event payloads.
- Verify no cross-tenant event leakage.
- Upload/download allowed files; reject invalid MIME, size, and unauthorized
  access.
- Verify storage persistence across container restart.

### S8 — Resilience, security, and operational checks

- Restart web and API containers; verify health and recovery.
- Restart staging DB only under a controlled test window; verify persistence.
- Exercise API timeout, dependency unavailable, and retry/error UI behavior.
- Inspect logs for unhandled exceptions and accidental secret/PII exposure.
- Run dependency audit and targeted authorization/input abuse tests.
- Record baseline latency and a bounded concurrency smoke on critical APIs.
- Verify backup restore in a separate disposable database before production
  cutover planning.

## Test data and isolation contract

- All fixtures use a unique run identifier and a dedicated staging tenant.
- Test identities are stored only in protected CI secrets or a secure test
  identity provider; never in repository source.
- Payment tests use provider sandbox credentials only.
- Each mutating test records created IDs and performs deterministic teardown.
- Tests must be safe to retry. If cleanup fails, mark the environment dirty and
  stop subsequent mutating suites.
- No suite may target production, production URLs, or production data.

## Evidence required per run

Store in the GitHub Actions run/artifacts:

- candidate SHA and workflow run URL;
- web/API image digests and revision labels;
- staging environment identifier (no secrets);
- browser/version and test counts;
- Playwright HTML/JUnit reports and failure traces;
- API request/response summaries with credentials and PII redacted;
- database assertions and fixture cleanup result;
- container health and relevant redacted logs;
- known exclusions and approved exceptions.

## Release decision

A migration is not accepted while any critical S2–S8 journey is unimplemented
or failing. A skipped test is not a pass. A test against an old staging image
is not evidence for the candidate. The production deployment workflow remains
manual and requires its separate approvals, backup/rollback plan, and release
window after staging acceptance.
