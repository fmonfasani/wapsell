# Wapsell — Backend Module & Domain Inventory v0.1

**Document ID:** WPS-ARCH-INVENTORY-001  
**Version:** 0.1  
**Date:** 2026-12-06  
**Status:** DRAFT — REPOSITORY EVIDENCE / NOT APPROVED  
**Repository:** `fmonfasani/wapsell`  
**Branch:** `migration/react19-rr8-stage-b-lazy-route-discovery-20261206`  
**Inspection scope:** NestJS root module, selected domain modules/services, Prisma schema, tenant-context and persistence infrastructure.

> This is a bounded code inventory, not a complete architecture audit. It records observed source structure and flags questions for deeper tracing. It does not authorize refactoring, module extraction, schema changes, migrations, API changes or production operations.

## 1. Executive findings

The backend is a **NestJS modular monolith** at the application/deployment boundary, with a substantial number of logical modules and a shared Prisma/PostgreSQL persistence layer.

Observed on this branch:

- `apps/api/src/app.module.ts` imports **41 active module classes** into the root application.
- `apps/api/prisma/schema.prisma` defines **106 Prisma models** and **33 enums**.
- Of those 106 models, **73 declare `empresaId`**, **19 declare `businessId`**, and **14 declare neither directly**. No model in this schema declares both fields directly.
- The schema therefore contains two tenant-key conventions coexisting across different models. This is not proof that all records are safely mapped or that `empresaId` and `businessId` are universally interchangeable.
- The backend has a canonical `BusinessContext` resolution path based on authenticated identity and ACTIVE Membership, plus a verified Business→Empresa adapter. However, comments and selected guards show legacy ERP paths still use `AuthenticatedUser` / `empresaId`. Adoption must be inventoried endpoint by endpoint.
- Prisma infrastructure includes `TenantPrismaService`, `CompanyScopedPrismaService`, a tenant filter extension and database-role/RLS design. The actual use of the scoped factory across every domain has not been proven by this inventory.
- Important domain modules import one another directly (for example Orders→Inventory and Payments→Sales). This is normal in a modular monolith but requires explicit dependency governance and cross-domain contract tests.
- Kafka infrastructure exists, but the inspected `KafkaService` publishes four hand-written event shapes and uses `any`; this is not yet evidence of a canonical event catalog, transactional outbox, schema registry or durable process orchestration.
- No BPMN engine was identified in this bounded inspection. A repository-wide search is still required before concluding that no BPMN-related code exists anywhere.

## 2. Evidence and inspection method

Files inspected on branch `migration/react19-rr8-stage-b-lazy-route-discovery-20261206`:

- `apps/api/src/app.module.ts`
- `apps/api/src/main.ts`
- `apps/api/package.json`
- `apps/api/src/auth/auth.module.ts`
- `apps/api/src/auth/guards/jwt-auth.guard.ts`
- `apps/api/src/auth/guards/permissions.guard.ts`
- `apps/api/src/authorization/authorization-engine.ts`
- `apps/api/src/business-context/business-context.module.ts`
- `apps/api/src/business-context/business-context.guard.ts`
- `apps/api/src/business-context/business-context.service.ts`
- `apps/api/src/membership/membership.module.ts`
- `apps/api/src/prisma/prisma.module.ts`
- `apps/api/src/prisma/tenant-prisma.service.ts`
- `apps/api/src/prisma/company-scoped-prisma.service.ts`
- `apps/api/src/orders/orders.module.ts`
- `apps/api/src/sales/sales.module.ts`
- `apps/api/src/inventory/inventory.module.ts`
- `apps/api/src/payments/payments.module.ts`
- `apps/api/src/cash-register/cash-register.module.ts`
- `apps/api/src/messaging/messaging.module.ts`
- `apps/api/src/catalog/catalog.module.ts`
- `apps/api/src/customers/customers.module.ts`
- `apps/api/src/purchases/purchases.module.ts`
- `apps/api/src/kafka/kafka.module.ts`
- `apps/api/src/kafka/kafka.service.ts`
- `apps/api/prisma/schema.prisma`

Counts are derived from source declarations in the inspected branch. They do not imply feature completeness, test coverage or production usage.

## 3. Root NestJS composition

The root `AppModule` currently composes the following active module classes:

| Area | Active module classes |
|---|---|
| Foundation | Prisma, DesignSystem, I18n |
| Identity / access | Auth, Users, Membership, MembershipRevocation, BusinessContext, Business, Authorizations, Tenants |
| Commerce | Catalog, Offers, Store, Cart (indirectly through Messaging), Orders, Sales, Customers, Loyalty, Explorer, PedidosWapsell |
| Financial / operational | Payments, MercadoPago, CashRegister, Purchases, Devoluciones, ARCA |
| Communication | Messaging, Email |
| Platform / governance | PlatformAdmin, Audit, Auditoria, Dossier, Invitations, Negocio |
| Operations / observability | Health, Reports, Performance, Observability, OrderEvents |

The source also contains commented/deferred imports for RefundQueue, SMSNotifications, Notifications, Search, Assets and SEO. They must not be counted as active root modules.

### 3.1 Architectural implication

The current application is not a small set of isolated bounded contexts: multiple business and cross-cutting capabilities are assembled in one root composition. The next audit must distinguish:

- actual Nest module boundaries;
- exported application services;
- direct service injection across domains;
- direct Prisma access by consumers;
- event-based integration;
- legacy modules that overlap in responsibility.

A NestJS module folder is not automatically a clean bounded context.

## 4. Domain module inventory — selected critical paths

| Module | Controllers / providers observed | Direct module dependencies | Initial assessment |
|---|---|---|---|
| Auth | Auth, customer auth, MFA, signup, buyer controllers/services, Passport/JWT | Prisma, Membership, BusinessContext, Email | Cross-cutting identity entry point; includes multiple actor types and onboarding flows |
| Membership | MembershipService | Prisma | Canonical identity↔Business membership read boundary |
| BusinessContext | BusinessContextGuard, BusinessContextService | Prisma, Membership (forwardRef) | Resolves authenticated actor to Business context; adapter to legacy Empresa |
| Catalog | Catalog, hierarchy and prices controllers; CatalogStructureService, ProductPhotosService | Prisma, BusinessContext | Business-scoped catalog; direct Prisma use remains present |
| Customers | CustomersController, CustomersService | Prisma, BusinessContext | Customer is a commercial domain, distinct from global User |
| Orders | Orders, customer cancellation, delivery controllers; OrdersService, DeliveriesService, deadline and courier retention services | Prisma, Inventory, BusinessContext, CustomerNotices, MercadoPago | Orchestrates order lifecycle and fulfillment; cross-domain payment/inventory coupling needs trace |
| Sales | SalesController, SalesService | Prisma, Inventory, Loyalty, Customers, BusinessContext | Sale domain invokes InventoryService; loyalty/customer coupling present |
| Inventory | InventoryController, InventoryService, StockEntriesService | Prisma, BusinessContext | Exports InventoryService for other modules; candidate authoritative stock capability |
| Payments | PaymentController, PaymentsController, PaymentService, Stripe and Mercado Pago provider services | Prisma, BusinessContext, Sales | Provider/payment lifecycle currently imports Sales; validate direction against approved Payment/Sale separation |
| CashRegister | CashRegisterController, CashRegisterService | Prisma, Authorizations, BusinessContext | Operational cash boundary; separate from Payment provider and Accounting |
| Purchases | PurchasesController, SupplierProductsController, PurchasesService, SupplierProductsService | Prisma, BusinessContext, Inventory | Purchase operations call Inventory capability; confirm receiving/stock movement contracts |
| Messaging | Messaging, customer chat and inbox controllers; MessagingService, Gateway, alerts and inbox services | AuthJwt, BusinessContext, MembershipRevocation, Prisma, Store, Cart, Email, CustomerNotices, MercadoPago | High orchestration surface; must remain interaction layer, not owner of Commerce rules |

## 5. Identity, authorization and tenant-context findings

### 5.1 Observed context flow

The source documents the following flow:

`JWT AuthenticatedUser → canonical User lookup → ACTIVE Membership → BusinessContext → verified Business-to-Empresa mapping → legacy company-scoped infrastructure`

Specific evidence:

- `BusinessContextGuard` runs only when applied; it resolves staff and customer identities separately.
- `BusinessContextService.resolveForAuthenticatedUser()` looks up the canonical User from the legacy user ID, loads Memberships and fails closed when none are ACTIVE.
- If more than one Membership is ACTIVE, it throws a conflict because explicit Business selection is not yet supported in this V1 path.
- It verifies the mapped Empresa exists and checks the legacy Usuario belongs to that company.
- `resolveForCustomer()` derives the Business boundary from the Customer record rather than trusting the JWT's `empresaId`.
- The BusinessContext module comment explicitly says the legacy ERP continues using `AuthenticatedUser/empresaId` unchanged.
- `BusinessContextService` comments identify the canonical context as an adapter to existing `forCompany` infrastructure.

### 5.2 Authorization

The inspected code contains:

- a global JWT guard and global PermissionsGuard registered in AppModule;
- a canonical authorization engine with enforce/shadow behavior;
- legacy permission and capability decorators/guards;
- per-request database reads for current user/account status and authorization decisions in selected paths.

This demonstrates an active transition from legacy authorization conventions to canonical permissions. It does not prove every route is covered by the canonical engine. Endpoint-level coverage and negative tests remain required.

### 5.3 Tenant persistence infrastructure

Observed persistence services:

- `PrismaService`: system/administrative Prisma client.
- `TenantPrismaService`: tenant-scoped Prisma client using the application DB URL.
- `CompanyScopedPrismaService`: creates company-scoped clients via `forCompanyWithRls`.
- `PrismaModule` exports PrismaService and CompanyScopedPrismaService, but not TenantPrismaService.
- Comments in the services refer to separate DB roles and PostgreSQL RLS, as well as application-level tenant filters.

**Open verification:** enumerate every injection of PrismaService versus CompanyScopedPrismaService, every direct model query, every `forCompany()` call, and every system-client allowlist entry. A service comment is not proof that every query uses the intended isolation boundary.

## 6. Prisma data model inventory

### 6.1 Structural counts

| Metric | Observed count |
|---|---:|
| Prisma models | 106 |
| Prisma enums | 33 |
| Models declaring `empresaId` | 73 |
| Models declaring `businessId` | 19 |
| Models declaring neither field directly | 14 |
| Models declaring both tenant fields directly | 0 |

These counts describe direct scalar fields only. A model without a direct tenant field may inherit scope through a parent relation, be global/platform-level, or require further review. Do not classify it as global solely from this count.

### 6.2 Domain grouping — preliminary, based on model names and relations

| Domain group | Models observed |
|---|---|
| Identity / tenancy / access | `User`, `Usuario`, `Empresa`, `Membership`, `UserEmpresa`, `Permiso`, `UsuarioPermiso`, `RoleTemplate`, `RoleCapability`, `RoleGrant`, `CapabilityDefinition`, `CapabilityGrant`, `RolNegocio`, `RolNegocioPermiso`, `Invitacion`, `PasswordResetToken`, `MfaFactor` |
| Customer / buyer | `Cliente`, `Comprador`, `CompradorDireccion`, `CompradorFavorito`, `CompradorToken`, `Legajo`, `DocumentoLegajo`, `PhoneNumber` |
| Catalog / pricing / offers | `Producto`, `Presentacion`, `Familia`, `Subfamilia`, `Tipo`, `Subtipo`, `ProductoFoto`, `Oferta`, `OfertaProducto` |
| Orders / fulfillment | `Pedido`, `PedidoItem`, `Entrega`, `PosicionRepartidor`, `PedidoWapsell`, `CheckoutPedido`, `Cart`, `CartItem` |
| Sales / returns | `Venta`, `VentaItem`, `DevolucionCliente`, `DevolucionClienteItem`, `DevolucionProveedor`, `DevolucionProveedorItem` |
| Inventory / procurement | `MovimientoStock`, `Lote`, `Ubicacion`, `Compra`, `CompraItem`, `Proveedor`, `ProductoProveedor`, `RecepcionCompra` |
| Payments / refunds / AR | `Pago`, `Payment`, `PaymentIntent`, `PaymentWebhook`, `Refund`, `Reembolso`, `ReembolsoPedido`, `PagoProveedor`, `CuentaCorriente`, `Deuda`, `AplicacionPago` |
| Cash | `Caja`, `AperturaCaja`, `ArqueoCaja`, `CierreCaja`, `MovimientoCaja`, `Autorizacion` |
| Messaging | `Conversation`, `ConversationAssociation`, `ConversationParticipant`, `ConversationPreference`, `ConversationReadState`, `Message`, `MessageReadReceipt`, `MessagingReadPreference`, `Attachment`, `CustomerLabel`, `CustomerLabelAssignment`, `Reaction`, `MessageStar` |
| Notifications / communications | `Notificacion`, `NotificationPreference`, `NotificationDigest`, `PushSubscription`, `SMSLog`, `SMSAlert`, `OTPSession`, `EmailTemplate`, `EmailLog`, `EmailPreference`, `EmailCampaign` |
| Analytics / operations / audit | `AnalyticsEvent`, `AnalyticsAggregation`, `AnalyticsDashboard`, `AuditLog`, `PerformanceMinute`, `BusquedaDiaria`, `DesignTokenVersion` |

Grouping is provisional. Final ownership must be assigned from behavior, service write paths, API contracts and approved specifications, not names alone.

### 6.3 Critical migration observation

The model set includes both legacy and canonical tenant conventions:

- Legacy operational models such as `Pedido`, `Venta`, `Producto`, `Cliente`, `Compra`, `Pago` and Cash models use `empresaId`.
- Newer platform/messaging/role-grant models such as `Membership`, `Conversation`, `Message`, `Attachment`, `Cart`, `RoleGrant` and `PushSubscription` use `businessId`.
- The schema includes both legacy `Usuario` and canonical `User`, as well as `UserEmpresa` and `Membership`.
- Payment-related models are not singular: `Pago` and `Payment` coexist, alongside `PaymentIntent`, `PaymentWebhook`, `Refund`, `Reembolso` and `ReembolsoPedido`.

This confirms why a global rename or blind model consolidation would be unsafe. The data transformation must be based on model-level ownership, foreign-key paths, uniqueness semantics, write authorities and historical record requirements.

## 7. Cross-domain dependency observations

Direct module imports observed:

| Consumer | Imported capability | Reason stated or inferred from source |
|---|---|---|
| Orders | Inventory | Stock operations |
| Orders | Mercado Pago | Online checkout/payment path |
| Sales | Inventory | SalesService invokes InventoryService.deductStock() |
| Sales | Loyalty | Customer level/discount calculation |
| Sales | Customers | Customer data and loyalty path |
| Payments | Sales | Current PaymentService dependency; exact direction/effects need service-level audit |
| Purchases | Inventory | Purchase receiving/stock capability |
| Messaging | Store, Cart, Mercado Pago | Conversation-to-cart/order and pre-order payment flows |
| Messaging | MembershipRevocation | Consume membership status change for transport invalidation |
| Messaging | CustomerNotices, Email | Customer notices and unread-message e-mails |

This is an initial import-level map, not a complete runtime call graph. The next pass must inspect constructor injection and method calls, then compare them with domain contracts.

## 8. Event and asynchronous integration

The inspected `KafkaModule` configures a Kafka client from environment variables. The inspected `KafkaService` exposes:

- `publishOrderCreated(orderData: any)` → `orders.created`
- `publishOrderUpdated(orderId, changes)` → `orders.updated`
- `publishInventoryUpdated(productId, stock, empresaId)` → `inventory.updated`
- `publishNotification(userId, empresaId, message)` → `notifications.sent`

The payloads are not represented by typed, versioned event contracts in this service; the method signatures use `any` for some data. This limited inspection does not establish which publishers are called, whether KafkaModule is imported into AppModule, whether consumers exist, or whether events are delivered transactionally.

**Required follow-up:** enumerate all producers/consumers and topics, payload schemas, tenant identifiers, retry/dead-letter behavior, idempotency, transaction coupling and operational monitoring. Do not assume Kafka is the orchestration engine for BPMN.

## 9. Findings requiring explicit follow-up

| ID | Finding | Risk | Required evidence / action |
|---|---|---|---|
| INV-001 | Legacy `empresaId` and canonical `businessId` coexist across model families | Data ownership and tenant migration errors | Complete model + relation + FK ownership matrix |
| INV-002 | Legacy `Usuario` and canonical `User` coexist with `UserEmpresa` and `Membership` | Identity duplication, ambiguous authority and transition risk | Trace auth, onboarding, membership lifecycle and all foreign keys |
| INV-003 | Legacy ERP endpoints are not uniformly shown to use BusinessContext | Tenant isolation gaps during coexistence | Endpoint-by-endpoint guard/context/scoped-Prisma coverage |
| INV-004 | Both `Pago` and `Payment` families coexist | Duplicate payment authority and reconciliation errors | Trace creation, webhook, refunds, sale links, cash and AR writes |
| INV-005 | Cross-domain imports are direct and sometimes reciprocal in concept | Coupling and circular dependency risk | Build static + runtime dependency graph and define published contracts |
| INV-006 | Kafka service exposes untyped event methods | Contract drift, duplicate/lost events | Event catalog and delivery semantics audit |
| INV-007 | Reporting/analytics models coexist with operational domains | Metrics may be mistaken for authoritative balances | Identify read/write paths and source-of-truth per metric |
| INV-008 | Root composition includes 41 active modules | Ownership boundaries and operational complexity | Complete module inventory, module exports and controller route map |
| INV-009 | No BPMN runtime confirmed in bounded inspection | Risk of designing around unverified assumptions | Repository-wide search for BPMN packages, XML, execution models, workers and tests |

## 10. Required next technical audit

The next controlled slice should produce these evidence artifacts before structural backend refactoring:

1. **Module dependency graph:** all NestJS modules, providers, controllers, exports, injected cross-domain services and cycles.
2. **Prisma ownership matrix:** all 106 models, direct tenant key, parent tenant path, relations, unique constraints, write-owning service and approved target domain.
3. **Endpoint security matrix:** route/controller, global and local guards, BusinessContext extraction, authorization declaration, Prisma access path and negative test.
4. **Payment lifecycle trace:** every `Pago` / `Payment` creation and update path, provider callback, refund/reversal, Sale association, Cash impact and AR allocation.
5. **Event catalog:** every Kafka/Socket.IO/local event producer and consumer, payload, tenant context, idempotency and delivery guarantees.
6. **Test evidence map:** unit/integration/E2E coverage by domain and the CI workflow that executes it.

Each artifact must distinguish VERIFIED, DOCUMENTED, INFERRED and OPEN. No code changes should be made from an import graph alone.

## 11. Non-goals and preservation constraints

This inventory does not authorize:

- renaming `empresaId` to `businessId`;
- deleting or merging `Usuario`, `User`, `UserEmpresa` or `Membership`;
- merging `Pago` and `Payment`;
- moving domain models or services between modules;
- replacing Kafka or introducing a new event broker;
- implementing a BPMN engine;
- changing DTOs, APIs, authentication/session behavior or tenant enforcement;
- schema migrations, data backfills, production deployments or infrastructure changes.

The current React/React Router framework upgrade remains a separate frontend runtime workstream and must preserve the NestJS backend contracts.

## 12. Change log

- **0.1 — 2026-12-06:** Initial bounded inventory from selected NestJS modules, tenant-context/persistence services, Kafka integration and complete Prisma model declarations on the migration branch.
