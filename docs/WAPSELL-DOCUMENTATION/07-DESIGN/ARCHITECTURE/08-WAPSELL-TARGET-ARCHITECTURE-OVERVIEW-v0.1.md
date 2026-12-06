# Wapsell — Target Architecture Overview v0.1

**Document ID:** WPS-ARCH-TARGET-001  
**Version:** 0.1  
**Date:** 2026-12-06  
**Status:** DRAFT — WORKING ARCHITECTURE OVERVIEW / NOT APPROVED  
**Repository:** `fmonfasani/wapsell`  
**Branch:** `migration/react19-rr8-stage-b-lazy-route-discovery-20261206`  
**Scope:** Platform-level target architecture and transition boundaries

> This document consolidates and cross-references existing approved directions and architecture specifications. It is not a replacement for Owner Rulings, the Decision Register, canonical Specifications, Contracts, Invariants, the approved ERP Core blueprint or the framework-upgrade ADR/plan. It does not authorize implementation, schema/API/event changes, migrations, infrastructure changes, deployment, deletion or replacement.

## 1. Purpose

Establish one coherent, evidence-based view of Wapsell's target application architecture so that framework modernization, ERP evolution, BPMN capability and future AI-assisted implementation do not create competing architectures or incompatible data transformations.

The target is a multi-Business SaaS platform, not a single-business POS and not merely an ERP screen set. Otra Ronda Más is the first Business operating on the platform, not the architectural tenant model.

This overview distinguishes:

- **AS-IS:** verified repository/runtime evidence;
- **TRANSITION:** controlled compatibility and migration work;
- **TO-BE:** target responsibilities and boundaries;
- **OPEN:** decisions or contracts that are not yet sufficiently specified.

## 2. Authority and source precedence

Apply the repository's established precedence:

`OWNER RULING > DECISION REGISTER > CANONICAL SPEC > TO-BE > AUDIT > WORKSHOP / PREPARATION > HISTORICAL`

Code, tests, migrations and execution results are the authority for claims about current implementation. A target specification is not proof that a feature exists.

This overview is subordinate to, and must be reconciled with, at least:

1. `docs/WAPSELL-DOCUMENTATION/03-DECISIONS/00-DECISION-REGISTER.md`
2. `docs/WAPSELL-DOCUMENTATION/07-DESIGN/ARCHITECTURE/00-ARCHITECTURE-BASELINE-v0.1.md`
3. `docs/WAPSELL-DOCUMENTATION/07-DESIGN/ARCHITECTURE/06-BLOCK-1-ARCHITECTURE-SPEC-v0.1.md`
4. `docs/WAPSELL-DOCUMENTATION/07-DESIGN/ARCHITECTURE/07-UNIFIED-REMIX-FRONTEND-ARCHITECTURE-SPEC-v0.1.md`
5. `docs/WAPSELL-DOCUMENTATION/07-DESIGN/ARCHITECTURE/02-ERP-CORE-TOBE-BLUEPRINT-v0.1.md`
6. `apps/wapsell-remix/ADR-001-react19-react-router8.md`
7. `apps/wapsell-remix/UPGRADE-EXECUTION-PLAN.md`
8. `apps/wapsell-remix/UPGRADE-ERP-BPMN-DATA-INTEGRATION.md`

Where these documents differ in authority, date, scope or status, this overview records the discrepancy rather than silently resolving it.

## 3. Confirmed target direction

The following are existing decisions/directions, not new decisions created here:

| Concern | Existing direction | Architectural consequence |
|---|---|---|
| Product identity | Wapsell is a platform; Business is the tenant; Otra Ronda Más is the first Business | Avoid hard-coding single-business assumptions into new platform capabilities |
| Identity | User is global; Membership connects User ↔ Business (N:N); Customer is distinct from User and may optionally link to one | Keep identity, tenant membership and commercial customer records separate |
| Backend authority | NestJS is the only backend/application API | No second backend and no direct frontend-to-database access |
| Persistence | PostgreSQL accessed through NestJS and Prisma | One persistence authority; domain ownership is enforced in the backend |
| Application topology | One unified web frontend with Customer, Business Operations and Platform Administration experience areas | One codebase/build/deployable frontend does not mean one shared authorization boundary |
| Backend style | Modular monolith initially | Logical domain boundaries; no microservices migration implied |
| ERP | ERP domains own their business records, rules and invariants | Cross-domain work goes through published capabilities/contracts |
| BPMN | Wapsell-owned BPMN capability is a target direction; engine/runtime details require a separate specification | BPMN coordinates processes; it does not become the owner of ERP records |
| AI-assisted engineering | Later capability for process design and staged code generation | Generated changes must be reviewable, testable and approved by a human |

The ERP Core & Financial Domains blueprint dated 2026-12-03 is marked **APPROVED** for Phase 1 functional/architectural direction. Its open decisions and explicit non-goals remain binding; this overview does not expand its scope.

## 4. AS-IS evidence snapshot (branch inspection: 2026-12-06)

This is a bounded snapshot, not a complete forensic audit.

| Area | Evidence observed | Confidence / limitation |
|---|---|---|
| Web application | `apps/wapsell-remix` exists; package manifest declares Remix v2, React 18.3.1, Vite 6.4.6 and Node >=22.22 | Verified from package manifest on this branch; migration work is in progress |
| API | `apps/api` exists; package manifest declares NestJS 12 and Prisma Client 5.22 | Verified from package manifest; module-by-module dependency audit not performed here |
| Database | `apps/api/prisma/schema.prisma` exists; PostgreSQL datasource; models include legacy `empresaId` and newer `businessId` ownership fields | Verified from schema excerpt; full ownership/relation inventory remains required |
| Mobile | `apps/mobile` exists | Directory existence only; runtime and release status not established |
| Shared packages | `packages/shared-types`, `packages/ui-kit`, `packages/design-system` exist | Existence verified; adoption and contract quality not established |
| Messaging/realtime | API dependencies include Socket.IO and KafkaJS; schema contains messaging entities | Dependency/model presence does not prove complete operational workflows |
| Tests and delivery | API and Remix manifests define test/build/lint scripts | Script presence does not prove coverage, passing CI or production readiness |
| BPMN | No executable BPMN engine was verified in this bounded inspection | Must perform repository-wide source/schema/test search before concluding absence |
| External services | API manifest includes Elasticsearch, email/SMS and push-related dependencies | Dependencies do not prove production configuration, availability or active use |

### 4.1 Important evidence caveats

- `docs/ARCHITECTURE.md` and `docs/README.md` contain older architectural descriptions and technology claims that must not be treated as a current runtime inventory without code verification.
- `docs/DECISIONS-CURRENT.md` contains a November 2026 Remix-only decision snapshot. It predates the current React 19 / React Router 8 migration direction and must be reconciled with the newer ADR and execution plan. The intended topology (one frontend) remains distinct from the framework version.
- `07-UNIFIED-REMIX-FRONTEND-ARCHITECTURE-SPEC-v0.1.md` identifies `otrarondamas` as its original target repository and describes a previous source inventory. Use it for approved topology/boundaries, not as proof of today's file tree or framework versions.
- The current Prisma schema contains both `empresaId` and `businessId`. Do not equate them or globally rename one to the other without a model-by-model ownership and foreign-key analysis.
- The approved ERP blueprint's online Order → Sale trigger and payment/cash/AR separation take precedence over older generic examples where they differ.

## 5. Target logical architecture

### 5.1 System context

```mermaid
flowchart TB
  subgraph Experience["Experience layer — one web application"]
    Customer["Customer Experience"]
    Business["Business Operations"]
    Platform["Platform Administration"]
    Mobile["Mobile clients"]
  end

  subgraph Backend["NestJS — only backend"]
    Edge["API / Authentication / Business Context"]
    App["Application use cases"]
    Domains["ERP domain capabilities"]
    BPMN["BPMN process capability — future, specified separately"]
    Cross["Audit / Notifications / Realtime / Integration"]
  end

  DB[("PostgreSQL + Prisma")]
  External["External providers and integrations"]

  Customer --> Edge
  Business --> Edge
  Platform --> Edge
  Mobile --> Edge
  Edge --> App
  App --> Domains
  App --> BPMN
  Domains --> DB
  BPMN --> App
  Cross --> External
  Domains --> Cross
```

The diagram is logical. It does not prescribe physical NestJS modules, folders, deployables, queue technology, database schemas or network topology.

### 5.2 Frontend responsibility

The unified web application is organized into three isolated experience areas:

- **Customer Experience:** public/customer journeys, storefront and customer account surfaces.
- **Business Operations:** authenticated Business-scoped operations such as catalog, orders, sales, inventory, cash and messaging.
- **Platform Administration:** privileged platform-level operations, separate from Business administration.

Frontend responsibilities:

- presentation, navigation and interaction;
- route-level data loading and form/action handling;
- client-side validation for usability;
- API integration through typed server-side/client-safe adapters;
- task inbox, BPMN designer and process monitoring UI when those capabilities are specified.

Frontend must not own authoritative business rules, authorization decisions, tenant selection authority, BPMN execution state or database persistence.

### 5.3 Backend responsibility

NestJS remains the only application backend and the security/business authority.

Logical responsibilities:

1. **API and edge:** transport, DTO validation, authentication entry points and error mapping.
2. **Identity and tenancy:** global User, Business, Membership, effective Business Context and platform identity boundaries.
3. **Authorization:** enforce Membership-scoped roles/permissions and privileged platform access.
4. **Application layer:** coordinate use cases and transactions across domain capabilities.
5. **Domain capabilities:** own business rules, entities, state transitions and domain invariants.
6. **Integration layer:** provider adapters, notifications, messaging/realtime and external systems.
7. **BPMN capability (future):** versioned process definitions/instances and orchestration, invoking domain application capabilities rather than mutating their persistence directly.

The logical dependency direction is:

`Experience → API/Application → Domain capabilities → Persistence and external adapters`

Cross-domain dependencies must be explicit and must not bypass the owning domain's rules.

## 6. Domain capability map

This map consolidates existing architecture material and the approved ERP blueprint. It is not a claim that every capability is implemented or authorized for the current MVP.

| Capability area | Owns | Must not become owner of |
|---|---|---|
| Platform Identity & Tenancy | User, Business, Membership, Business Context, platform identity lifecycle | Customer commercial history or ERP transactions |
| Authorization | Membership-contextual roles, permissions and access decisions | Business domain state transitions |
| Customer / CRM | Business-scoped Customer profile and commercial relationship | Global User identity |
| Catalog & Pricing | Product/catalog identity, Business assortment and pricing rules per approved specs | Stock movement or Sale lifecycle |
| Orders & Fulfillment | Order lifecycle, confirmation and delivery/fulfillment evidence | Payment provider lifecycle or cash custody |
| Sales | Confirmed commercial operation and immutable Sale facts | Provider settlement, Cash ledger or General Ledger |
| Inventory | Stock, reservation, physical movements and inventory integrity | Sale or Order lifecycle |
| Payments | Payment lifecycle, provider references, callbacks, refunds and reconciliation evidence | Sale confirmation, cash balance or AR ledger |
| Cash / Treasury | Operational cash custody, cash sessions/movements; future bank/provider settlement capabilities | Sale, Payment authorization or accounting journals |
| Accounts Receivable | Customer obligations, allocations, outstanding balances and aging per approved contract | Payment provider state or General Ledger |
| Purchases / Suppliers / AP | Existing purchase and supplier capabilities; expansion subject to approved scope | Inventory or Cash records through direct mutation |
| Messaging | Conversations, messages, delivery/read state and contextual communication | Commerce business rules |
| Reporting & Analytics | Read models and metrics with declared source-of-truth semantics | Authoritative writes to operational domains |
| BPMN Process Engine (future) | Process definitions, versions, instances, task/job state, incidents and process history | Sales, Inventory, Payments, Cash, AR or other domain records |
| AI Engineering Agent (later) | Process-to-capability mapping and reviewable code/test/spec proposals | Unreviewed code merges, arbitrary production access or direct DB writes |

**Important ERP distinctions from the approved blueprint:**

- Order and Sale are distinct.
- Online Order → Sale creation occurs at the approved delivery trigger (`ENTREGADO`); POS may originate a Sale directly.
- Stock reservation and physical stock decrement are different facts.
- Payment lifecycle is independent of Sale lifecycle.
- Payment approval does not automatically mean physical cash receipt or provider settlement.
- Cash, Accounts Receivable and Accounting are separate responsibilities.
- Fiscal invoicing/ARCA and General Ledger are outside the initial MVP unless later authorized.

## 7. Cross-cutting architecture rules

### 7.1 Tenant and identity safety

- Business is the tenant/isolation boundary.
- User is global.
- Membership is the contextual User ↔ Business relationship.
- Customer is distinct from User and may optionally be linked.
- Every protected Business operation must use a trusted, server-established Business Context and valid Membership according to the approved contracts.
- Client-supplied Business identifiers are not authoritative.
- Missing or invalid context must fail closed.
- Tenant isolation must be tested negatively, including nested relations, unique lookups, writes and background execution.

This section states the approved conceptual/security direction; exact enforcement details remain governed by the applicable Contracts and Owner decisions.

### 7.2 Domain ownership and data integrity

- Each domain owns its authoritative records and invariants.
- Other domains use published application capabilities/contracts.
- No direct cross-domain repository/table writes to bypass domain rules.
- Cross-domain effects must be traceable, idempotent and recoverable.
- Historical commercial/financial facts must not be silently rewritten; corrections use explicit reversal/cancellation/refund semantics from the approved domain specifications.
- Long-running workflows must not depend on a single database transaction spanning human or external-provider waits.

Outbox/Inbox, saga/process-manager and retry mechanisms are candidate implementation patterns only; their adoption requires a separate design decision and technical specification.

### 7.3 BPMN boundary

The future BPMN engine coordinates business processes; it does not replace domain application services.

A BPMN Service Task must call a registered application capability exposed by its owning domain. The engine must not write directly to ERP tables.

A future BPMN specification must define at minimum:

- supported BPMN 2.0.2 elements and conformance profile;
- definition/version lifecycle and immutable deployed versions;
- process-instance and task lifecycle;
- timer, message and service-task execution semantics;
- retry, timeout, incident, compensation and manual recovery behavior;
- tenant isolation and authorization;
- idempotency, audit and process history;
- migration policy for running instances when a new process version is deployed;
- import/export validation and executable-subset limitations.

No engine product/library or custom-engine decision is made by this overview.

### 7.4 AI-assisted engineering boundary

AI-assisted process-to-code generation is a later capability, not part of the current frontend framework migration.

Target workflow:

`Business requirement → BPMN/process specification → capability mapping → gap analysis → code/contracts/tests proposal → isolated branch/PR → automated validation → human review/approval`

AI must not:

- execute arbitrary generated code against production;
- bypass domain contracts or tenant authorization;
- apply database migrations or change production data autonomously;
- merge or deploy its own changes without the required human authorization.

## 8. Transition architecture and migration boundaries

The program must use controlled, incremental transitions rather than a simultaneous rewrite.

| Workstream | In scope now | Explicitly out of scope for framework PRs |
|---|---|---|
| Frontend runtime | Remix v2/Vite → React Router 7 bridge → RR8 Framework Mode; React 18 → React 19 | ERP behavior redesign or new frontend topology |
| Frontend/backend integration | Preserve NestJS API contracts and session/auth semantics while validating framework compatibility | DTO/API/auth/session/tenant contract redesign |
| Data architecture | Inventory mixed legacy/new ownership and document mapping dependencies | Prisma schema changes, data backfills or destructive renames |
| ERP domains | Maintain approved target boundaries and identify specification gaps | New business behavior without approved specification/readiness |
| BPMN | Define future requirements and integration boundary | Engine implementation or process data schema |
| AI generation | Define governance and future workflow | Autonomous code/data/production mutation |
| Infrastructure | Preserve current build/container/health behavior during upgrade | Platform/cloud replacement or production cutover |

Use **AS-IS → TRANSITION → TO-BE** for each affected capability. Each transition must identify:

- current authoritative data/behavior;
- target authoritative data/behavior;
- compatibility requirements;
- reads and writes during coexistence;
- identifier and foreign-key mapping;
- backfill/reconciliation method, if later authorized;
- rollback/recovery criteria;
- tests proving no loss of operational/audit history.

The `Empresa` → `Business` and `Usuario` → `User + Membership` transformations require model-by-model ownership maps and explicit approval. A global field rename is prohibited.

## 9. Quality attributes and verification obligations

No numerical NFR target is invented here. The following are mandatory categories for downstream requirements and tests:

| Quality attribute | Required evidence |
|---|---|
| Tenant isolation | Cross-Business negative tests across reads, writes, relations, background jobs and realtime |
| Authorization | Positive and negative tests for Membership status, role, permission and Platform Admin boundaries |
| Data integrity | Transaction/concurrency tests for stock, sales, payments, cash and AR according to their contracts |
| Auditability | Traceable actor, Business context, operation, before/after evidence and correlation identifiers where specified |
| Reliability | Idempotency, retries, timeout handling and recoverability for external/process operations |
| Performance | Measured baselines and workload-specific budgets before setting thresholds |
| Security | Threat modeling, secret handling, input validation, dependency and application security checks |
| Operability | Health/readiness, structured logs, metrics, traces and actionable alerts |
| Compatibility | API/session/event contracts and mobile-client compatibility |
| Accessibility/usability | Experience-specific acceptance and accessibility checks |

CI green is necessary but not sufficient. Acceptance requires the relevant behavior tests, build/container evidence and security/tenant checks for the changed capability.

## 10. Architectural decisions still required

This overview intentionally does not close the following decisions:

| ID | Decision needed | Why it matters | Required artifact / gate |
|---|---|---|---|
| ADR-TARGET-001 | Confirm consistency and precedence of all current architecture documents against Owner rulings | Prevent conflicting architecture authority | Document reconciliation / Owner review |
| ADR-TARGET-002 | NestJS module dependency and public-contract policy | Prevent cross-domain coupling | Module map + contract rules |
| ADR-TARGET-003 | Business Context and Membership enforcement implementation | Security-critical tenant boundary | Approved auth/tenancy contracts + negative tests |
| ADR-TARGET-004 | Canonical data ownership for every Prisma model | Mixed `empresaId`/`businessId` state | Model/FK ownership matrix |
| ADR-TARGET-005 | Event publication and reliable cross-domain integration patterns | Avoid lost/duplicated side effects | Event catalog + delivery semantics |
| ADR-TARGET-006 | Reporting/read-model strategy and source-of-truth rules | Prevent analytics from becoming a write authority | Data flow/read-model specification |
| ADR-TARGET-007 | BPMN engine strategy: build vs integrate | Large cost, conformance and operational impact | BPMN requirements + evaluated options |
| ADR-TARGET-008 | BPMN executable subset, versioning and running-instance policy | Runtime correctness and upgrade safety | BPMN engine technical specification |
| ADR-TARGET-009 | AI generation permissions and approval controls | Prevent unsafe autonomous changes | AI governance and security specification |
| ADR-TARGET-010 | Runtime/operational NFR budgets | Capacity and resilience cannot be guessed | Measured baseline + approved NFRs |

These are candidate tracking identifiers, not approved ADRs and not entries in the canonical Decision Register.

## 11. Implementation gates

No structural implementation should be derived from this overview alone.

For each implementation slice, require:

1. applicable Owner ruling / canonical requirement identified;
2. specialized SPEC and scope confirmed;
3. AS-IS evidence and disposition recorded;
4. target responsibility and contract defined;
5. invariants and failure/exception behavior defined;
6. tests/evals and acceptance criteria defined;
7. migration/rollback plan where data or compatibility changes;
8. task-local readiness approval;
9. implementation and CI evidence;
10. review and delivery record.

The current React/React Router framework upgrade continues under its own ADR and execution plan. This architecture overview must not block or broaden that workstream.

## 12. Next controlled activities

1. Reconcile the architecture document inventory and authority/status metadata; identify stale, duplicate or superseded statements without deleting history.
2. Build the **module/capability inventory** from NestJS source, mapping each current module to domain owner, Prisma models, APIs, events, external dependencies and tests.
3. Build the **Prisma model ownership matrix**, including every `empresaId` and `businessId` relation and the actual FK graph.
4. Build the **cross-domain dependency map** from imports, injected services, Prisma access and event publishers/consumers.
5. Compare those evidence maps against the approved ERP Core blueprint and existing Contracts.
6. Submit only genuine unresolved decisions for Owner ruling; do not turn technical assumptions into decisions.
7. Keep all schema/API/data changes outside the framework migration until their own specification and authorization gates are complete.

## 13. Change log

- **0.1 — 2026-12-06:** Initial consolidated target architecture overview based on current branch documentation, selected repository manifests and Prisma schema evidence. Draft only; no implementation authorization.
