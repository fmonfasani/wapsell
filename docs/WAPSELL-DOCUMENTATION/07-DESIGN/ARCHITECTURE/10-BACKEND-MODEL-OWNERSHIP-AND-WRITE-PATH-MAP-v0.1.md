# Backend model ownership and service write-path map

- Document ID: WPS-ARCH-MAP-002
- Version: 0.1
- Status: Draft — evidence-based technical inventory, not an approved target design
- Inspected ref: `migration/react19-rr8-stage-b-lazy-route-discovery-20261206`
- Inspected commit: `f5243b85b73f3550069a289d0717c83c1e055c4c`
- Scope: Prisma schema and selected NestJS service implementations in `apps/api`.

## 1. Evidence rules

**VERIFIED** means directly observed in source. **INFERRED** means provisional ownership based on service operations/naming. **OPEN** means endpoint/runtime/test verification remains. Static inspection does not prove runtime reachability, full call graphs, test coverage or production behavior.

## 2. Persistence access patterns

### 2.1 Company-scoped factory

**VERIFIED:** `CompanyScopedPrismaService.forCompany(companyId)` delegates to `forCompanyWithRls(this.prisma, companyId)`. Its source comment states that tenant filters are applied to models keyed by `empresaId` or `businessId`.

| Service | Observed models / responsibilities |
|---|---|
| OrdersService | Pedido, Empresa, Venta, Pago, Lote, MovimientoStock, AuditLog, PosicionRepartidor |
| SalesService | Producto, Cliente, Empresa, Caja, AperturaCaja, Venta, Pago, MovimientoCaja, AuditLog |
| InventoryService | Producto, Lote, MovimientoStock |
| PurchasesService | Proveedor, ProductoProveedor, Compra, CompraItem, RecepcionCompra, PagoProveedor, DevolucionProveedor, Lote, MovimientoStock |
| CartService | Cliente, Cart, Producto, CartItem |
| CustomersService | Cliente, Venta, Pedido |
| CashRegisterService | Caja, AperturaCaja, MovimientoCaja, Usuario, ArqueoCaja, AuditLog, CierreCaja |
| LoyaltyService | ReglaFidelizacion and product taxonomy lookups |
| AuthorizationsService | UsuarioPermiso, Autorizacion |
| CatalogStructureService | Familia, Subfamilia, Tipo, Subtipo, Producto |

**OPEN:** verify transaction callbacks, nested relation writes, helper calls and raw SQL preserve tenant isolation on every path. Use of the factory is evidence of intended scoping, not proof of every path.

### 2.2 Direct PrismaService with explicit tenant predicates

| Service | Observed models | Evidence / review |
|---|---|---|
| PaymentService | Venta, Payment, PaymentIntent, Refund, PaymentWebhook | **VERIFIED:** many queries filter `empresaId`; some unique-key reads are followed by explicit tenant comparisons. Review provider-event and webhook resolution. |
| DevolucionesService | DevolucionCliente, Empresa, Venta, Cliente, DevolucionClienteItem, AuditLog, Pago, Reembolso, Producto, Lote, MovimientoStock, MovimientoCaja | **VERIFIED:** inspected queries repeatedly include `empresaId`. Review every transactional write and state transition. |
| ReportsService | Venta, Pedido, Reembolso | **VERIFIED:** inspected source queries filter `empresaId`. |
| MessagingService | Conversation, Message, ConversationParticipant, Attachment, Reaction, Empresa, Pedido, Producto, Membership, User and related models | **VERIFIED:** inspected operations commonly filter `businessId`; legacy ERP reads use `empresaId`; inspected raw SQL includes explicit tenant joins/predicates. |
| MembershipService | User, Membership | **VERIFIED:** global identity and business membership access. |
| BusinessContextService | Cliente, Empresa, Usuario; MembershipService | **VERIFIED:** resolves identity and business context. |

Direct PrismaService usage is not automatically a defect. Here isolation is distributed across individual query predicates and must be audited path by path. Do not mass-rewrite without parity tests.

## 3. Provisional domain ownership

Ownership is **INFERRED** from current service write paths and requires domain-owner confirmation. This is not permission to move or rename tables.

| Domain | Primary models observed | Main service(s) |
|---|---|---|
| Identity & access | User, Usuario, Membership, UserEmpresa, UsuarioPermiso, Permiso, RoleGrant, CapabilityGrant, Autorizacion | Auth, Membership, BusinessContext, Authorizations |
| Business / tenant registry | Empresa and business mapping | Business, BusinessContext, Tenants, PlatformAdmin |
| Customer / CRM | Cliente, Comprador, customer labels/preferences | Customers, Auth customer, Messaging |
| Catalog | Producto, Familia, Subfamilia, Tipo, Subtipo, Presentacion, ProductoFoto, Oferta, OfertaProducto | Catalog, Sales, Cart |
| Inventory | Lote, MovimientoStock | Inventory, Purchases, Sales, Orders, Devoluciones |
| Procurement | Compra, CompraItem, Proveedor, ProductoProveedor, RecepcionCompra, DevolucionProveedor, PagoProveedor | Purchases |
| Orders & delivery | Pedido, PedidoItem, Entrega, PosicionRepartidor | Orders, Deliveries |
| Sales / POS | Venta, VentaItem | Sales, Orders, Devoluciones |
| Payments & refunds | Pago, Payment, PaymentIntent, PaymentWebhook, Refund, Reembolso, ReembolsoPedido, AplicacionPago | Payment, Sales, Orders, Devoluciones |
| Cash management | Caja, AperturaCaja, CierreCaja, ArqueoCaja, MovimientoCaja | CashRegister, Sales, Devoluciones |
| Loyalty | ReglaFidelizacion | Loyalty, Sales |
| Messaging | Conversation, ConversationAssociation, ConversationParticipant, ConversationPreference, Message, Attachment, Reaction, MessageReadReceipt, ConversationReadState, CustomerLabel | Messaging |
| Audit | AuditLog and audit records | Audit, Auditoria; domain services also write audit entries |
| Analytics / reporting | AnalyticsEvent, AnalyticsAggregation, AnalyticsDashboard | Analytics, Metrics, Reports, Admin |
| Communications | EmailTemplate, EmailLog, EmailPreference, EmailCampaign, SMSLog, SMSAlert, Notification | Email, SMS, Notifications, CustomerNotices |
| Storefront / checkout | Cart, CartItem, CheckoutPedido, Comprador* | Cart, Store, Auth/Comprador |

## 4. Cross-domain write paths verified

1. OrdersService injects InventoryService and also writes Lote/MovimientoStock during order transitions.
2. SalesService injects InventoryService, LoyaltyService and CustomersService; it writes Venta, Pago, MovimientoCaja and AuditLog.
3. PurchasesService writes Lote and MovimientoStock during receipt/return processing.
4. DevolucionesService injects SalesService and writes return, stock, payment/refund, cash and audit records.
5. CartService injects InventoryService and imports offer/price helpers.
6. MessagingService integrates Store, Cart, Customer notices and payment-related helpers, and directly queries legacy commerce plus canonical identity.
7. CashRegisterService injects AuthorizationsService.

These dependencies are not inherently wrong in a modular monolith. They are coupling edges to formalize as public domain capabilities/use cases. BPMN should orchestrate domain commands, not issue arbitrary Prisma writes.

## 5. High-priority findings

### F1 — Two identity representations coexist
**VERIFIED:** schema contains `User`, `Usuario`, `Membership`, `UserEmpresa`. BusinessContextService maps canonical User to legacy Usuario and validates business membership/context.  
**Risk:** duplicated identity lifecycle and synchronization drift.  
**Next:** ADR for source of truth and lifecycle. No rename/merge during frontend upgrade.

### F2 — Two payment/refund families coexist
**VERIFIED:** schema contains legacy `Pago`, `Reembolso`, `ReembolsoPedido` and newer `Payment`, `PaymentIntent`, `PaymentWebhook`, `Refund`. PaymentService uses newer family; Sales/Orders/Devoluciones use legacy payment/refund paths.  
**Risk:** inconsistent statuses, reconciliation and reporting.  
**Next:** map provider flows and financial invariants before selecting a canonical ledger/adapter.

### F3 — Two tenant-scoping patterns coexist
**VERIFIED:** core ERP services use CompanyScopedPrismaService; Payments, Devoluciones, Reports and Messaging use direct PrismaService with explicit tenant predicates in inspected paths.  
**Risk:** uneven enforcement and missed predicates.  
**Next:** endpoint audit plus automated cross-tenant negative tests. Do not label direct Prisma usage unsafe without evidence.

### F4 — Cross-domain writes are distributed
**VERIFIED:** Orders, Sales, Purchases and Devoluciones write inventory, financial, cash and audit records across domains.  
**Risk:** duplicated invariants and unclear transaction ownership.  
**Next:** domain-owned commands and transaction boundaries; BPMN orchestrates them.

### F5 — Messaging has a large change surface
**VERIFIED:** MessagingService is ~127 KB in inspected source and persists many messaging records while querying legacy commerce and canonical identity.  
**Risk:** mixed responsibilities and broad regression surface.  
**Next:** map gateway/controller callers before splitting.

### F6 — Global identity and tenant membership need distinct boundaries
**VERIFIED:** messaging/membership code accesses User and Membership alongside business-scoped conversations.  
**Next:** define globally-owned identity fields, business-owned membership fields and exposure rules.

## 6. Limitations

- Does not prove every Prisma model has one authoritative owner.
- Does not prove every controller/service method or runtime path was exhaustively inspected.
- Does not prove RLS enforcement for every connection, role, transaction or raw SQL path.
- Does not establish Kafka/Socket.IO delivery guarantees or outbox/inbox completeness.
- Does not authorize schema changes, backfills, API changes or production deployment.
- Does not change React 19 / React Router 8 upgrade scope.

## 7. Next technical steps

1. Complete per-model inventory: direct tenant key, inherited tenant path, relations, unique constraints and indexes.
2. Trace controller/gateway endpoints to service methods and tenant/auth context.
3. Audit raw SQL, webhooks and unique-key lookups.
4. Add cross-tenant negative tests for Orders, Sales, Inventory, Payments, Devoluciones, Messaging and Membership.
5. Create ADRs for identity and payment/refund canonicalization before data migration.
6. Keep backend schema/data changes outside framework upgrade PRs.

## 8. Source files inspected

`apps/api/prisma/schema.prisma`; `apps/api/src/prisma/company-scoped-prisma.service.ts`; `orders/orders.service.ts`; `sales/sales.service.ts`; `inventory/inventory.service.ts`; `purchases/purchases.service.ts`; `payments/payment.service.ts`; `cart/cart.service.ts`; `customers/customers.service.ts`; `cash-register/cash-register.service.ts`; `messaging/messaging.service.ts`; `membership/membership.service.ts`; `business-context/business-context.service.ts`; `devoluciones/devoluciones.service.ts`; `reports/reports.service.ts`; `loyalty/loyalty.service.ts`; `catalog/catalog-structure.service.ts`; `authorizations/authorizations.service.ts`.
