# Wapsell — Security, Authorization, RLS and Payment Webhook Audit

- **Document ID:** WPS-AUD-SEC-005
- **Version:** 0.1
- **Status:** Draft — source inspection, not a production penetration test
- **Branch inspected:** `migration/react19-rr8-stage-b-lazy-route-discovery-20261206`
- **Inspected HEAD:** `fd0a26dd7aa2cca71db67fdf7be7857b387cf982`
- **Date:** 2026-12-06

## 1. Executive assessment

The repository contains substantive security controls: global JWT authentication, a canonical role-permission engine whose default mode is `enforce`, explicit BusinessContext resolution, tenant-scoped Prisma extensions backed by PostgreSQL RLS, separate database roles, and integration tests for payment-webhook idempotency and cross-business isolation.

However, the implementation is not yet a uniformly enforced security boundary. The most concrete operational blocker is that the payment webhook endpoints are behind the global JWT guard while their provider callers do not send application JWTs. The controller itself documents this. Consequently, signature verification is not sufficient to make those routes callable by Stripe/MercadoPago; the global guard rejects requests first.

A second architectural risk is the split database access model: `PrismaService` is explicitly the cross-business `wapsell_system` client with BYPASSRLS, while `CompanyScopedPrismaService` is the tenant `wapsell_app` client. This is intentional, but the security guarantee depends on the system-client allowlist being complete and continuously enforced. PaymentService uses the system client and therefore relies on explicit company predicates in application code.

**Conclusion:** the repository has meaningful controls, but do not treat the security architecture as fully closed for production payment callbacks or as a complete prerequisite sign-off for BPMN workflows that cross domains.

## 2. Findings

### SEC-01 — Payment webhook endpoints were blocked by global JWT authentication

- **Severity:** Critical (functional/security boundary)
- **Status:** JWT bypass and provider-specific signature verification implemented in source; automated test execution and provider sandbox validation pending
- **Evidence:**
  - `apps/api/src/app.module.ts` registers `JwtAuthGuard` as the first global `APP_GUARD`.
  - `apps/api/src/payments/payment.controller.ts` declares `POST /pagos/webhooks/stripe` and `POST /pagos/webhooks/mercadopago`, but neither handler nor controller is marked `@Public()`.
  - The same controller contains an explicit note: the routes remain behind global JwtAuthGuard; providers send no JWT; real deliveries are rejected until the provider integration is replaced.
  - The handlers verify a signature only after the global guard has already run.
- **Impact:** real provider callbacks cannot reach signature verification/dispatch without an application JWT. Payment state may fail to reconcile from provider events.
- **Remediation committed:** only `handleStripeWebhook` and `handleMercadoPagoWebhook` now carry `@Public()`, which exempts those handlers from the global JWT guard. Both retain `@CanonicalPermission(PROVIDER_WEBHOOK)`, mandatory signature checks, and stored-record tenant resolution. Ordinary payment routes remain authenticated.
- **Regression test added:** `apps/api/src/payments/payment.controller.spec.ts` asserts both webhook handlers are public to JWT but retain the provider-webhook policy, and that payment-intent creation is not public.
- **Still required:** run focused Jest tests and add HTTP/E2E tests proving no JWT + valid provider signature succeeds, invalid/missing signature fails, raw body is preserved, and tenant ownership is derived from stored payment/refund records. Provider sandbox validation remains mandatory.
- **Do not:** make the whole controller public or accept tenant/company ID from callback query/body.

### SEC-02 — The system database role bypasses RLS; safety relies on application-level scoping

- **Severity:** High
- **Status:** Verified role configuration and client wiring; completeness of allowlist enforcement requires test execution
- **Evidence:**
  - `apps/api/prisma/db-roles/roles.sql` creates `wapsell_app` with `NOBYPASSRLS` and `wapsell_system` with `BYPASSRLS`.
  - `apps/api/src/prisma/prisma.service.ts` explicitly describes PrismaService as the system client for cross-business code (login, recovery, platform administration, webhooks, jobs).
  - `apps/api/src/prisma/company-scoped-prisma.service.ts` connects the tenant client to RLS and applies a company filter.
  - `apps/api/src/payments/payment.service.ts` injects PrismaService and performs cross-business capable queries; many methods include explicit `empresaId` predicates, but this is application enforcement, not database RLS.
  - `apps/api/prisma/db-roles/grants.sql` grants broad DML to both roles with targeted revocations.
- **Impact:** any unscoped query accidentally introduced in code using PrismaService can cross tenant boundaries. RLS does not provide a second barrier for that client.
- **Required remediation:** enforce a strict, test-backed system-client allowlist; add static/architecture tests that reject PrismaService injection from tenant-facing domain services unless explicitly approved; audit every allowed system-client call for tenant predicate, identity scope, and purpose. Prefer tenant-scoped clients for ordinary business commands and reads.

### SEC-03 — RLS policy deployment is broad, but model coverage must be reconciled with the current Prisma schema

- **Severity:** High
- **Status:** Partially verified
- **Evidence:**
  - `20261125010000_rls_por_negocio/migration.sql` enables RLS on 80 tables.
  - It defines tenant policies for the listed tables; `Empresa` has separate SELECT/UPDATE policies, and `RoleTemplate` allows global templates to be read while restricting tenant-owned writes.
  - The migration's base policy compares `empresaId` or `businessId` against `current_setting('app.business_id', true)`.
  - `apps/api/src/prisma/business-context.ts` sets this value with `set_config(..., true)` in a transaction and wraps operations in transactions; interactive transactions set it once at start.
  - The schema inventory previously found 106 Prisma models. This audit did not execute a complete schema-to-policy diff against all live tables.
- **Impact:** models/tables added after the RLS migration, tables without direct tenant keys, and child tables relying on relationships may not be protected by a direct policy. Do not infer coverage from the 80-table migration alone.
- **Required remediation:** generate a deterministic comparison of all deployed PostgreSQL tables and Prisma models against RLS enabled/forced state, policy expressions, role grants, and tenant ownership path. Add CI assertion that every tenant-owned table has a policy or an explicitly reviewed exemption. Confirm no privileged owner/superuser connection is used by runtime API.
- **Important:** the migration uses ENABLE; this audit has not established FORCE ROW LEVEL SECURITY for table owners. Table-owner bypass behavior must be included in the role/runtime verification.

### SEC-04 — Webhook signature implementations are mocks, not production provider verification

- **Severity:** High
- **Status:** Verified in source
- **Evidence:**
  - `stripe-provider.service.ts` labels itself a mock and computes HMAC-SHA256 over `JSON.stringify(payload)`; it does not implement Stripe's official timestamped `Stripe-Signature` scheme or raw-body verification.
  - `mercadopago-provider.service.ts` labels itself a mock and verifies a simplified HMAC over JSON payload; it extracts `v1` but does not implement the official manifest/request-id/data-id signing contract.
  - Both fail closed when their webhook secret is absent, which is good, but that does not make the format provider-compatible.
- **Impact:** a valid production provider signature is not demonstrated to verify correctly; request-body reserialization can also invalidate or weaken signature semantics.
- **Required remediation:** use official SDK/provider-documented verification with the exact raw request bytes and required headers; validate timestamps/request identifiers and replay protection; test against provider-generated fixtures. Keep secrets out of logs and repository.

### SEC-05 — Canonical authorization is active by default, but the guard topology has multiple authorization paths

- **Severity:** High
- **Status:** Verified in source; route-level completeness remains open
- **Evidence:**
  - `authorization-engine.ts` defaults `AUTHZ_ENGINE_MODE` to `enforce`; unknown environment values also fall back to enforce.
  - `PermissionsGuard` is registered globally after `JwtAuthGuard`; `StaffIdentityGuard` runs third.
  - `AuthorizationGuard` is provided/exported by AuthModule but is not registered as a global APP_GUARD in `app.module.ts`. It must therefore be attached explicitly on routes that use `@Authorize` metadata.
  - `BusinessContextGuard` is provided/exported by BusinessContextModule but is not registered globally in AppModule; route/controller coverage must be verified.
  - `PermissionsGuard` handles `@RequirePermission` and canonical declarations; `AuthorizationGuard` handles `@Authorize` capabilities. `PROVIDER_WEBHOOK` is marked NOT_APPLICABLE by the canonical engine, but the JWT guard still blocks the current webhook routes before that policy can help.
- **Impact:** a route can carry metadata without the corresponding guard actually running if its decorator/guard pairing is incomplete. Different route families may have different authorization chains.
- **Required remediation:** enumerate every controller route and record decorators plus effective global/controller/method guards; fail CI when `@Authorize` appears without AuthorizationGuard or tenant-sensitive route lacks a verified BusinessContext path. Test guard order and metadata inheritance at HTTP integration level.

### SEC-06 — BusinessContext resolution fails closed for staff identity, but the V1 single-membership assumption constrains SaaS tenancy

- **Severity:** Medium (product/architecture constraint)
- **Status:** Verified in source
- **Evidence:** `BusinessContextService.resolveForAuthenticatedUser` maps legacy Usuario to canonical User, requires exactly one ACTIVE Membership, rejects zero and multiple active memberships, verifies Business→Empresa equivalence, and checks legacy Usuario.empresaId matches the resolved company.
- **Impact:** this is safe against arbitrary tenant selection, but a user with multiple active businesses cannot switch context in V1. Also, the guard is not global; controllers must resolve or enforce context themselves.
- **Required remediation:** keep fail-closed behavior; implement explicit server-validated business selection before multi-business memberships are enabled. Audit every tenant-facing route to ensure it derives business context from authenticated identity, not client-supplied IDs.

### SEC-07 — Webhook idempotency and cross-business isolation have meaningful integration coverage, but are not a substitute for HTTP signature tests

- **Severity:** Medium
- **Status:** Verified test source; execution result not checked in this audit
- **Evidence:** `apps/api/test/integration/p11-2-payment-webhooks.integration-spec.ts` covers cross-business payment/refund isolation, duplicate events, concurrent duplicate delivery, retry after unprocessed event, foreign-business duplicate, and resolving business from stored payment/refund.
- **Impact:** useful service-level coverage exists, but it does not prove provider callback routes are reachable, signature validation is provider-correct, or raw HTTP payloads are validated.
- **Required remediation:** retain these tests and add controller/E2E tests for the real HTTP boundary and official provider signature fixtures.

## 3. RLS mechanics verified in source

1. Runtime tenant role: `wapsell_app`, configured `NOBYPASSRLS`.
2. Runtime system role: `wapsell_system`, configured `BYPASSRLS`.
3. `CompanyScopedPrismaService.forCompany(companyId)` applies `companyScopeExtension` and RLS context.
4. `setBusiness` uses transaction-local `set_config('app.business_id', businessId, true)`.
5. Per-operation queries are wrapped with a short transaction; interactive transactions set context once at transaction start.
6. The emergency SQL script disables RLS on the migration's table set; comments say it is emergency-only and not run by deploy. Its existence is operationally sensitive and should be access-controlled/runbook-protected.

## 4. BPMN readiness decision

**BPMN can be designed at the conceptual/process level, but cross-domain execution must not be enabled broadly yet.**

Before a workflow engine can execute business commands, close these prerequisites:
- Every workflow command must execute under a verified tenant context and least-privilege principal.
- The workflow runtime must not receive the general BYPASSRLS system client as an unrestricted Prisma dependency.
- Domain commands must enforce canonical authorization and domain invariants independently of the BPMN caller.
- Provider callbacks must be reachable through provider-specific authentication and must be idempotent.
- Add audit correlation IDs and durable event/command outcomes before orchestrating payment, stock, sales, and cash operations.

## 5. Prioritized remediation sequence

| Priority | Work item | Exit criterion |
|---|---|---|
| P0 | Correct webhook route authentication chain | Provider callbacks reach signature verification without JWT; invalid signatures rejected |
| P0 | Implement official Stripe/MercadoPago signature verification | Provider-generated fixtures pass; replay/timestamp policy tested |
| P1 | Prove system-client allowlist and tenant query coverage | Static test + reviewed allowlist + tenant-crossing integration tests |
| P1 | Schema-to-RLS completeness audit | Every tenant table covered or explicitly exempted; FORCE/owner behavior verified |
| P1 | Route/guard coverage matrix | Every route's effective guard chain and tenant context are explicit and tested |
| P2 | Multi-business context selection | Explicit membership selection is server-validated and cannot be spoofed |
| P2 | BPMN execution security contract | Workflow commands run with tenant, actor, capability, correlation and idempotency context |

## 6. Scope limitations

- This is source-code inspection of the named branch and commit, not a live production database inspection.
- Source inspection only; the new Jest regression test has not yet been executed in this environment. No live provider callback was sent.
- No secret values or environment contents were inspected or reproduced.
- No changes to application logic, schema, migration history, or production configuration were made.
- Severity is an engineering prioritization, not a formal external penetration-test rating.


## 7. Follow-up implementation — webhook JWT boundary

After the initial audit, commit `0a59abbffecd95220c008d5993660a31bd4e35e7` adds `@Public()` to the two provider webhook handlers only. Commit `be08bb8a387ef95d6f91fce34b965ada7558cb69` adds a metadata regression test.

This removes the known JWT-layer rejection without weakening provider signature requirements. It is a narrow code fix, **not** a declaration that payment webhooks are production-ready: official Stripe/MercadoPago signature verification and HTTP-level tests remain open. The test has been committed but was not executed during this inspection.


## 8. Follow-up implementation — provider signature formats

Commits on the inspected branch:
- `9a8ab951`: enable Nest raw-body capture (`rawBody: true`).
- `b4ccdbaa` and `5bdb0a09`: Stripe signature verification over the exact raw bytes, signed as `timestamp.rawBody`, HMAC-SHA256, constant-time digest comparison, and a default 300-second timestamp tolerance (configurable with `STRIPE_WEBHOOK_TOLERANCE_SECONDS`).
- `84cc9b1e` and `89370fa8`: Mercado Pago manifest verification using `data.id` from the query, `x-request-id`, and `ts` from `x-signature`; HMAC-SHA256 and constant-time comparison.
- `4192218a`, `7092507a`, `dd53f703`: controllers now pass raw Stripe body and Mercado Pago signature context to their respective validators; only webhook handlers remain JWT-public.
- `0ef962e8`: provider signature tests rewritten for the documented signing formats.

The implementation follows Stripe's signed raw-payload/timestamp format and Mercado Pago's documented manifest. Sources: Stripe's official Node webhook implementation (<https://github.com/stripe/stripe-node/blob/master/src/Webhooks.ts>) and Mercado Pago's official webhook documentation (<https://www.mercadopago.com.ar/developers/en/docs/checkout-pro-preferences/payment-notifications>).

**Validation status:** code and tests are committed, but no local Jest/typecheck run or provider sandbox delivery was executed in this session. Do not mark the webhook integration production-ready until CI and sandbox validation pass. The current payment provider classes still contain mock payment-intent/confirm/refund operations; this work only replaces webhook signature validation.


## 9. Additional hardening — authenticated event semantics

Further review identified a critical distinction between provider signature verification and authorization to change payment state:

- Stripe signs the full raw event body. The controller now accepts only supported PaymentIntent event types, maps `payment_intent.succeeded` / `payment_intent.payment_failed` to the domain's internal event names, and uses `data.object.id` as the provider payment ID. The signed event ID remains the idempotency key.
- Mercado Pago's documented manifest signs the notification's `data.id`, request ID and timestamp, but does not authenticate arbitrary JSON body fields such as `action`. The controller now checks that the body `data.id` matches the signed query identifier and acknowledges the notification without changing financial state. A future authenticated Mercado Pago API lookup is required before marking a payment completed/failed. This is intentionally fail-closed; it avoids treating unsigned notification body fields as proof of payment.
- Added controller unit tests for Stripe event mapping, missing payment identifiers, Mercado Pago signed-ID mismatch, and the no-state-transition acknowledgement behavior.

This means Mercado Pago notifications are signature-validated and safely acknowledged, but **automatic Mercado Pago payment-state synchronization is intentionally not enabled yet**. Implementing it requires a real provider API client using the correct business credential and a reconciliation flow; the current provider operations are still mocks.

Validation remains pending CI completion and provider sandbox testing.


## 10. Mercado Pago route consolidation — use the existing real checkout integration

Repository inspection found that Wapsell already has a separate, more complete Mercado Pago integration under `apps/api/src/payments/mercadopago/`:
- Per-Business OAuth connections with encrypted access/refresh tokens (`MercadoPagoAccountService`).
- Real provider payment lookup using the connected Business token.
- Collector ID, external reference, Business/order ownership, amount and payment status checks.
- Idempotent payment recording with serializable transaction retry.
- Existing integration coverage in `p11-5-mercadopago-checkout.integration-spec.ts`.

The generic `/pagos/webhooks/mercadopago` controller had been a competing partial implementation. It has now been consolidated to delegate to the existing `MercadoPagoCheckoutService.handleNotification`; `PaymentsModule` imports `MercadoPagoModule`. Thus both the established `/cobros/mercadopago/webhook` and generic payment webhook entry point use the same provider lookup and persistence logic instead of an acknowledgement-only path.

The notification handler was also hardened: `data.id` must come from the signed query string; it cannot fall back to an unsigned JSON body value. If the body includes `data.id`, it must match the signed query identifier. Added integration cases for missing signed query IDs and body/query mismatch.

This supersedes the earlier statement that Mercado Pago reconciliation still needed to be designed from scratch. The canonical reconciliation path already existed; the work here wires the generic controller to it and closes the unsigned-ID fallback.
