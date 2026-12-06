# ERP + BPMN — Integration with the React 19 / React Router 8 Upgrade

**Document ID:** WAPSELL-UPGRADE-ERP-BPMN-001  
**Version:** 0.1  
**Date:** 2026-12-06  
**Status:** PROPOSED — OWNER DIRECTION RECORDED / TECHNICAL SPECIFICATION REQUIRED  
**Workstream:** React 19 + React Router 8 Framework Mode migration  
**Repository:** `fmonfasani/wapsell`  
**Branch at creation:** `migration/react19-rr8-stage-b-lazy-route-discovery-20261206`

> This document integrates the ERP + BPMN product direction into the existing frontend/framework upgrade. It does not replace the accepted ADR-001, UPGRADE-EXECUTION-PLAN, the frozen unified frontend architecture specification, canonical product specifications or Owner decisions. It does not authorize Prisma schema changes, database migrations, data backfills, API contract changes, production deployment or destructive operations.

---

## 1. Executive decision and objective

Wapsell's ERP and first-party BPMN 2.0 process platform must be designed as part of the same long-term architecture that the current React 19 / React Router 8 upgrade is preparing.

This is not a second, independent project and not a reason to interrupt or restart the framework migration. The current upgrade remains the controlled frontend-runtime workstream. ERP/BPMN becomes an explicit target-architecture and data-compatibility workstream inside it, with its own design and implementation gates.

The combined target is:

1. **One React frontend application** in React Router 8 Framework Mode, React 19 and TypeScript, with isolated Customer, Business Operations and Platform Administration experience areas.
2. **One NestJS backend** as the only authority for ERP business rules, process execution, authorization and persistence.
3. **One PostgreSQL persistence authority**, accessed through NestJS and the existing Prisma layer.
4. **A modular ERP domain architecture** whose modules own their data and business invariants.
5. **A Wapsell-owned BPMN 2.0.2 modeling and execution capability**, integrated through explicit backend application contracts.
6. **A staged data transformation** from the existing Otra Ronda Más / legacy Company model to the approved Wapsell Business, User and Membership model, without losing operational history or breaking the first Business.

The framework upgrade must leave the system in a state where the future ERP and BPMN capabilities can be added without another frontend consolidation, another authentication/session rewrite, or an avoidable data-model redesign.

## 2. Repository facts and current upgrade baseline

### 2.1 Existing product and application boundary

The repository README distinguishes the running Otra Ronda Más ERP/POS from Wapsell as the target multi-Business platform. The operational system is the first Business using Wapsell; the platform target must not be mistaken for already completed functionality.

The frozen unified frontend architecture specification defines the target topology:

- one frontend application;
- three isolated experience areas: Customer, Business Operations and Platform Administration;
- NestJS remains the only backend;
- PostgreSQL accessed through NestJS and Prisma remains the persistence authority;
- existing frontends are preserved until capabilities are migrated and verified;
- no micro-frontends, second backend or direct frontend database access.

This document preserves those boundaries.

### 2.2 Framework migration baseline

The migration ADR and execution plan establish this sequence:

1. Classic Remix → Remix Vite, while remaining on Remix v2;
2. adopt Remix v2 future flags individually;
3. Remix v2 → React Router v7 Framework Mode;
4. adopt v8 compatibility flags on v7;
5. React Router v8 + React 19.2.7 or newer, Vite 7 or newer and Node 22.22 or newer.

The current candidate branch has already moved beyond the initial Classic Remix baseline. The latest execution plan records Stage A as integrated into main, the first three Remix v2 future flags as merged, and `v3_lazyRouteDiscovery` as the current candidate. Exact candidate CI/PR evidence must continue to be checked against the current head SHA.

The frontend application contains 118 route modules in the recorded inventory. Its route families include business, customer, platform, authentication, API/resource and other routes. The root route owns SSR document composition, dynamic Business/Customer manifests and production service-worker registration.

### 2.3 Existing backend and data boundary

The current architecture documents NestJS as the only backend, PostgreSQL as the database and Prisma as the persistence layer. The framework upgrade explicitly protects:

- NestJS endpoints and DTOs;
- Prisma schema and migrations;
- authentication, sessions, authorization and tenant isolation semantics;
- transaction boundaries and persistence semantics;
- Socket.IO/WebSocket and Kafka contracts;
- business calculations and commercial workflows.

The inspected Prisma schema already contains a mixture of legacy `empresaId` ownership and newer `businessId` references in parts of the model (for example, the inspected Customer/Cart/Messaging areas). This is a migration-sensitive condition: field names and identifiers must not be assumed equivalent merely because they refer to the same Business concept.

No Wapsell-owned BPMN engine or executable BPMN runtime was identified in the inspected migration artifacts. Its existence and implementation status must be re-established through a complete source/schema/test audit before any feature is claimed.

---

## 3. Combined architecture target

### 3.1 Responsibility boundaries

| Layer | Owns | Must not own |
|---|---|---|
| React Router 8 frontend | Customer/Admin/Platform UI, route loaders/actions, forms, BPMN designer UI, task inbox and monitoring views | ERP business invariants, direct database access, BPMN execution state transitions |
| NestJS API / application layer | Authentication, Business Context, authorization, application use cases, public module contracts, BPMN APIs and task handlers | Frontend routing/build behavior |
| ERP domain modules | Authoritative business entities, rules, validation and domain writes | BPMN token state or generic process-engine internals |
| BPMN engine module | Process definitions/versions, process instances, tokens, task/job execution, incidents, history and orchestration | Ownership of Sales, Inventory, Payments, Customers or Finance records |
| Prisma/PostgreSQL | Durable persistence, relational constraints, transaction boundaries and migrations | Business process decisions hidden in ad hoc SQL or frontend code |
| AI-assisted implementation layer (later stage) | Propose BPMN, map tasks to capabilities, prepare code/contracts/tests and reviewable changes | Unreviewed production writes, unrestricted DB access or bypassing approval |

### 3.2 ERP domain ownership

The ERP should be a modular monolith initially. Candidate bounded contexts include:

- Platform: Business, User, Membership, Organization/Location where defined, authorization and platform administration;
- Customer and CRM;
- Catalog and Products;
- Pricing and Promotions;
- Sales and Orders;
- Inventory and Stock;
- Purchasing and Suppliers;
- Payments;
- Cash and Financial Operations;
- Fulfillment;
- Messaging and Notifications;
- Reporting and Analytics.

This is a target capability map, not a declaration that every module is approved, implemented or ready for a physical split. Existing canonical specifications and Owner decisions remain authoritative. The current Commerce MVP scope and the broader ERP ambition must be reconciled before adding modules that exceed the approved MVP.

Each module owns its authoritative data and business invariants. Other modules call published application capabilities or consume explicit events. No module or BPMN handler may bypass another module by writing directly to its private tables.

### 3.3 BPMN ownership and integration

Wapsell BPMN is a first-party backend capability. It should be implemented inside the NestJS modular monolith initially, with the frontend providing the designer and operations UI.

The target standard is OMG BPMN 2.0.2. The engine must publish an explicit supported execution profile. XML import/export compatibility must not be confused with complete execution conformance.

BPMN Service Tasks invoke registered, versioned ERP application capabilities. For example:

- `sales.createOrder`;
- `sales.confirmOrder`;
- `inventory.reserveStock`;
- `inventory.releaseReservation`;
- `payments.requestPayment`;
- `finance.registerCollection`.

These names are illustrative only; they are not approved contracts.

The engine must never write to Sales, Inventory, Payments or Finance tables directly. A task handler calls the owning module's public application contract, which enforces authorization, Business Context, validation, idempotency and domain invariants.

### 3.4 Process-first feature traceability

Every new business feature must identify:

`Business Outcome → Process → ERP Capability → API/Contract → BPMN Orchestration (when needed) → Tests → Evidence`

Not every code change is a business process. Framework fixes, refactors, build configuration and infrastructure maintenance do not need artificial BPMN nodes. They still follow the upgrade plan's engineering gates.

A feature is not complete because a screen, endpoint or BPMN diagram exists. Its end-to-end business outcome must be tested.

---

## 4. Data migration and compatibility strategy

This is the most important integration constraint. The React Router / React upgrade and the ERP data transformation are related architecturally, but they are **not the same migration operation**.

### 4.1 Separate the migration planes

| Plane | Scope | During current framework upgrade? |
|---|---|---|
| Frontend runtime | Remix → React Router 8; React 18 → React 19; Vite and route/runtime compatibility | **YES — current workstream** |
| Frontend/API integration | Preserve and document loaders/actions, auth/session, Business Context, request/response contracts | **YES — compatibility and regression only** |
| ERP domain architecture | Define ownership, bounded contexts, invariants and process integration points | **YES — design and contract preparation** |
| Physical data model | Prisma schema, relational constraints, indexes and new process-engine tables | **NO — separate approved implementation gate** |
| Legacy data transformation | Backfill, identifier mapping, Company/Empresa → Business, User/Membership conversion and historical data reconciliation | **NO — separate approved migration plan and execution** |
| BPMN runtime data | Process definitions, versions, instances, variables, jobs, tasks, incidents and history | **NO — after engine specification and data-model approval** |
| Production cutover | Data cutover, deployment, DNS/infrastructure, rollback and operational acceptance | **NO — separate authorization** |

The framework upgrade must prepare the interfaces and compatibility boundaries required by later data migration. It must not smuggle database changes into framework PRs.

### 4.2 Canonical identity and Business ownership

The data transformation must follow the approved conceptual direction already recorded in Wapsell documentation:

- `Business` is the canonical Business/tenant boundary.
- `User` is a global platform identity.
- `Membership` represents a User's relationship to a Business and is central to contextual authorization.
- `Customer` remains distinct from `User`; association is optional and controlled.
- Business-scoped data must be accessed only under a server-established, authorized Business Context.
- The first operating Business must retain its identity, commercial history and operational continuity.

Do not perform a blind global rename of `empresaId` to `businessId`. The current schema already contains mixed naming and relationships. A field-by-field ownership and lineage map is required.

### 4.3 Required data migration artifacts before any schema/data change

Create and approve the following in the dedicated data-transformation workstream:

1. **AS-IS schema inventory:** every Prisma model, field, primary/foreign key, unique constraint, index, enum and migration.
2. **Business ownership matrix:** classify each model as global, Business-scoped, User-owned, Customer-owned, process-engine-owned or derived/read-model data.
3. **Identifier mapping:** legacy `Empresa.id` to canonical `Business.id`, including rules for preserving IDs or mapping them explicitly.
4. **Identity mapping:** `Usuario` to global `User` and `Membership`, without merging `Customer` into `User`.
5. **Foreign-key dependency graph:** identify parent/child relationships, composite keys, uniqueness and cross-Business constraints.
6. **Historical data policy:** preserve Sales, Orders, Payments, Cash, Inventory Movements, Purchases, Customer history and AuditLog semantics.
7. **Backfill specification:** deterministic, repeatable, idempotent transformation with counts and reconciliation queries.
8. **Compatibility window:** define how old and new application versions coexist during rollout, including read/write authority. Do not assume dual writes are safe.
9. **Rollback and recovery:** define restore point, reverse mapping or forward-fix strategy, cutover gates and operator procedures.
10. **Verification suite:** row counts, financial totals, stock balances, orphan detection, unique constraints, tenant isolation and representative historical journeys.

### 4.4 Expand → migrate → contract

The proposed data transformation pattern is:

1. **Expand:** add compatible structures and constraints without breaking the current production application.
2. **Backfill:** transform historical data with repeatable, auditable jobs and reconciliation.
3. **Validate:** prove referential integrity, Business isolation, financial/stock totals and application behavior.
4. **Switch authority:** change reads/writes only after the compatibility and cutover gates are approved.
5. **Contract:** remove legacy structures only after the rollback window closes and evidence confirms no remaining dependency.

This is a proposed strategy. Exact mechanics, dual-read/write decisions, migration tooling and rollback method remain open until the data migration specification is approved.

### 4.5 BPMN persistence must be tenant-safe and versioned

When BPMN runtime persistence is designed, it must account for:

- Process Definition and immutable Definition Version;
- Process Instance bound to one exact definition version;
- Execution tokens and concurrent branches;
- Typed process variables and sensitive-data classification;
- Service Task and User Task instances;
- Timers, scheduled jobs and message correlation;
- Retry state, incidents, error details and manual recovery;
- Execution history and audit trail;
- Business ownership and platform/global templates;
- retention, archival and deletion policy.

Every Business-owned definition, instance, task, variable, job and incident must be scoped and authorized by the effective Business Context. Global templates must be explicitly distinguished from Business-owned definitions.

A new BPMN instance must never be allowed to change its process definition implicitly when a newer version is published. Running instances remain bound to their starting version unless an explicit migration operation is designed and approved.

### 4.6 Event and transaction reliability

Long-running business processes must not be implemented as a single open database transaction.

The target design must specify:

- transactional boundaries inside each ERP module;
- idempotent task handlers;
- reliable event publication/consumption (Outbox/Inbox where required);
- duplicate message and webhook handling;
- retryable vs terminal failures;
- explicit compensation for completed business effects;
- durable process checkpoints and restart recovery.

A retry must not duplicate a payment, Sale, stock movement or other financially/operationally significant effect.

---

## 5. How this integrates with the existing React Router upgrade stages

The existing ADR-001 and UPGRADE-EXECUTION-PLAN remain in force. The table below adds ERP/BPMN design dependencies without changing the framework stage order.

| Existing stage | Framework objective | ERP/BPMN integration deliverable | Data boundary |
|---|---|---|---|
| A — Remix Vite | Move from Classic compiler to Vite on Remix v2 | Preserve route tree, API clients, auth/session and Business context boundaries | No schema or data changes |
| B — Remix v2 future flags | Adopt flags individually | Audit loaders/actions, fetcher persistence, lazy route discovery and serialization for future process/task screens | No schema or data changes |
| C — React Router v7 | Migrate packages/imports/configuration | Keep route families separated by Customer, Business Operations and Platform Admin; preserve backend-owned authorization | No schema or data changes |
| D — v8 compatibility flags | Adopt v8 behaviors while on v7 | Validate route module splitting, middleware, environment boundaries and future process/task route conventions | No schema or data changes |
| E — React Router 8 + React 19 | Complete target frontend runtime | Establish stable UI integration points for ERP modules, BPMN Designer, task inbox and process monitoring | No schema or data changes |
| F — ERP/domain foundation | Separate, explicitly approved workstream after framework gates | Finalize domain ownership, Business Context, API contracts, invariants and ERP capability roadmap | Schema/data changes only under separate approval |
| G — BPMN runtime MVP | First-party engine in NestJS | Definitions, versions, execution, service tasks, incidents and Order-to-Cash integration | New process tables only after approved BPMN data specification |
| H — AI-assisted implementation | Final capability stage | AI proposes BPMN and generates missing handlers/contracts/tests in a reviewable branch/PR | Generated migrations remain proposals until reviewed and approved |

The current React Router upgrade must not be held hostage by a premature BPMN engine implementation. Equally, it must not introduce frontend or API assumptions that make the later ERP/BPMN architecture harder.

---

## 6. Frontend requirements for the ERP/BPMN target

The unified React Router application should reserve clear experience boundaries:

- **Customer Experience:** customer catalog, cart, orders, account and conversational commerce.
- **Business Operations:** ERP workspaces such as sales, inventory, purchasing, cash, customers, orders and operational tasks.
- **Platform Administration:** Business onboarding, platform controls, global configuration and platform-level monitoring.

BPMN UX should be integrated as Business Operations / Platform Administration capabilities according to authorization:

- Process catalog and templates;
- BPMN diagram editor;
- Definition validation and version publishing;
- Human task inbox;
- Process instance detail and timeline;
- Incidents and retry/manual recovery controls;
- Operational metrics and audit.

The frontend displays and commands process state through NestJS APIs. It does not execute BPMN tokens, evaluate authoritative business rules or write process tables directly.

The current framework migration must preserve SSR, route IDs/URLs, auth/session behavior, deep links, dynamic manifests, service-worker lifecycle, uploads, SSE/streaming and realtime behavior. New process screens should use the same server/client boundaries and authorization conventions.

---

## 7. AI-assisted process-to-code generation — later stage

AI-assisted implementation is an explicit long-term product objective, not a prerequisite for the current framework upgrade or first ERP release.

The intended staged workflow is:

1. Interpret a natural-language business requirement and identify actors, triggers, rules and outcomes.
2. Ask for unresolved decisions rather than inventing business rules.
3. Propose BPMN 2.0.2 XML and a readable diagram.
4. Validate the model against Wapsell's supported execution profile.
5. Map each Service Task to an existing ERP capability where possible.
6. Identify missing ERP capabilities and contracts.
7. Generate only the missing handlers, application services, adapters, schemas, tests, docs and migration proposals.
8. Run static checks, tests, security checks and process simulations in an isolated environment.
9. Produce a reviewable branch/PR with diffs, test evidence and known limitations.
10. Require human review and explicit authorization before merge, deployment or process publication.

AI must not generate duplicate implementations of capabilities that already exist. It must not write directly to domain tables or bypass module contracts. Generated code and migrations are untrusted until reviewed.

---

## 8. Required decisions and blockers

The following are open and must be resolved in the appropriate specifications before implementation:

1. Reconcile the frozen single-frontend architecture specification with the final React Router 8 implementation details without silently changing its approved product boundaries.
2. Confirm the canonical Business/Organization/Location hierarchy and exact ownership of each existing Prisma model.
3. Reconcile legacy `Empresa` and newer `businessId` fields and their foreign-key/unique constraints.
4. Approve the User/Membership and Customer/User migration mechanics.
5. Define the ERP MVP capability sequence and reconcile broader ERP scope with canonical Commerce MVP scope.
6. Define Sales/Order/Payment/Inventory transaction boundaries and the Order-to-Cash state machine.
7. Define BPMN engine scope, supported BPMN 2.0.2 execution profile and runtime persistence model.
8. Decide global BPMN templates vs Business-owned process definitions.
9. Define Service Task contracts, handler versioning, authorization and idempotency.
10. Define Outbox/Inbox, timers, job execution, retry, incidents, compensation and process recovery.
11. Define data retention, audit, process history and sensitive variable handling.
12. Define the AI generation sandbox, review workflow and deployment boundary.

No item in this list is considered decided merely because it appears in this document.

---

## 9. Acceptance criteria for the integrated transformation

### Current framework upgrade

The React Router 8 / React 19 migration is complete only when the existing UPGRADE-EXECUTION-PLAN and UPGRADE-VALIDATION-MATRIX gates pass on the exact PR head SHA, including typecheck, lint, unit tests, production build, E2E, Docker runtime, CI and security review.

Additionally:

- no Prisma schema or migration changes are present in framework-only commits;
- no NestJS DTO/API, authentication/session, authorization, tenant, transaction, Socket.IO or Kafka contract changes are introduced;
- all three experience areas retain their authorization boundaries;
- route, SSR, PWA and customer/business manifests remain correct.

### ERP/data transformation

Before a production data migration:

- approved AS-IS/TO-BE ownership and identifier mapping exists;
- all model relationships and constraints are mapped;
- backfill is deterministic and idempotent;
- row counts, financial totals, stock balances and historical records reconcile;
- cross-Business access tests pass;
- rollback/recovery is rehearsed;
- the first Business continues to operate without data loss.

### BPMN runtime

Before a process can be considered production-ready:

- supported BPMN elements are documented and validated;
- process definitions are versioned and instances are durable;
- process execution survives worker/server restart;
- duplicate retries do not duplicate ERP side effects;
- tenant isolation applies to definitions, instances, tasks, jobs and variables;
- incidents and manual recovery are auditable;
- end-to-end process tests verify both happy and failure paths.

---

## 10. Change-control and document evolution

This document is an integration addendum to the existing framework upgrade, not a replacement for its execution contract.

For each new ERP/BPMN feature:

1. Update the relevant ERP capability, BPMN process and data ownership sections here.
2. Create or update the dedicated canonical specification, contract, invariant and test plan.
3. Record any Owner decision and conflict resolution.
4. Link the implementation PR and exact test evidence.
5. Distinguish PROPOSED, SPECIFIED, APPROVED, IMPLEMENTED and VERIFIED states.
6. Do not change the framework upgrade's protected invariants by implication.
7. Keep schema/data migrations in separately approved PRs and rollout plans.

### Change log

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-06 | Integrates the Wapsell ERP + BPMN 2.0.2 direction into the React 19 / React Router 8 upgrade, defines the separation of frontend and data migration planes, and records future ERP/BPMN and AI implementation gates. |

---

## 11. Source documents and references

Repository documents:

- [ADR-001 — React 19 / React Router 8 target](./ADR-001-react19-react-router8.md)
- [Upgrade baseline](./UPGRADE-BASELINE.md)
- [Upgrade execution plan](./UPGRADE-EXECUTION-PLAN.md)
- [Upgrade validation matrix](./UPGRADE-VALIDATION-MATRIX.md)
- [Unified frontend architecture specification](../../docs/WAPSELL-DOCUMENTATION/07-DESIGN/ARCHITECTURE/07-UNIFIED-REMIX-FRONTEND-ARCHITECTURE-SPEC-v0.1.md)
- [Prisma schema](../api/prisma/schema.prisma)
- [Repository README and AS-IS distinction](../../README.md)

External technical standard:

- [OMG BPMN 2.0.2](https://www.omg.org/spec/BPMN/2.0.2/)

Official React Router migration reference:

- [React Router v7 → v8 upgrade guide](https://reactrouter.com/upgrading/v7)

---

**End of version 0.1 — integrated architecture direction; no database or production migration authorized.**
