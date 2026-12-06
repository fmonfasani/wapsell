# Core ERP API endpoint-to-service and authorization map

- Document ID: WPS-ARCH-API-004
- Version: 0.1
- Status: Draft — source inspection, not a security certification
- Inspected commit: `f5243b85b73f3550069a289d0717c83c1e055c4c`
- Scope: selected controllers in `apps/api/src`; route decorators, injected services, permission decorators and context resolution.

## 1. Evidence boundary

This map records what is visible in the selected controller source. Decorators are not proof of the complete runtime guard chain: global guards, metadata semantics, module wiring and tests must also be inspected. It does not establish that a permission mapping is correct for every business role.

## 2. Controller-to-service map

| Area | Controller(s) | Service(s) injected | Base route(s) |
|---|---|---|---|
| Cash management | CashRegisterController | CashRegisterService, BusinessContextService | `/caja` |
| Customer / CRM | CustomersController | CustomersService, BusinessContextService | `/clientes` |
| Returns | DevolucionClienteController | DevolucionesService, BusinessContextService | `/devoluciones` |
| Inventory | InventoryController | InventoryService, CompanyScopedPrismaService, BusinessContextService, StockEntriesService | `/inventario` |
| Team / membership | MembershipController | MembershipRevocationService, TeamManagementService | `/memberships` |
| Messaging | MessagingController | MessagingService, MessagingGateway, MessagingAlertsService, BusinessContextService and optional collaborators | `/messaging/conversations` |
| Messaging inbox | MessagingInboxController | MessagingInboxService, MessagingGateway, MessagingService | `/messaging` |
| Orders | OrdersController | OrdersService, BusinessContextService and optional collaborators | `/pedidos` |
| Delivery | DeliveriesController | DeliveriesService, BusinessContextService | `/entregas` |
| Payments | PaymentController | PaymentService, BusinessContextService, StripeProviderService, MercadoPagoProviderService | `/pagos` |
| Sale payment collection | PaymentsController | SalesService, BusinessContextService | `/ventas/:ventaId/pagos` |
| Procurement | PurchasesController | Purchas​esService, BusinessContextService | root controller with `/proveedores`, `/compras` routes |
| Sales / POS | SalesController | SalesService, BusinessContextService | `/ventas` |

## 3. Permission and context patterns observed

### 3.1 Business operations with dossier guard

The following controllers have class-level `@UseGuards(ApprovedDossierGuard)` in inspected source: CashRegister, Customers, Devoluciones, Inventory, Orders, Deliveries, Payment, Purchases and Sales.

This adds a dossier approval condition to the route surface. Its interaction with global authentication, canonical permissions and legacy permission checks must be validated through guard registration and tests.

### 3.2 Canonical permissions and legacy permission decorators coexist

Examples observed:
- Cash: `CASH_VIEW`, `CASH_OPEN`, `CASH_CLOSE`, `caja.gastos`.
- Customers: `CUSTOMERS_VIEW`, `CUSTOMER_WRITE`, `clientes.gestionar`.
- Returns: `RETURNS_VIEW`, `REFUNDS_MANAGE`, `RETURNS_RECEIVE`, `PAYMENTS_REFUND`, plus legacy return/payment permissions.
- Inventory: `INVENTORY_VIEW`, `INVENTORY_ADJUST`, `inventario.ajustes`.
- Orders: `ORDERS_VIEW`, `ORDERS_MANAGE`, `ORDER_CANCEL`, `COURIER_PAYOUTS`, plus `pedidos.gestionar`.
- Payments: `PAYMENTS_REGISTER`, `PAYMENTS_VIEW`, `PAYMENTS_REFUND`, plus legacy sales permissions.
- Purchases: `PURCHASES_VIEW`, `PURCHASES_MANAGE`, plus `compras.gestionar`.
- Sales: `CATALOG_VIEW`, `SALES_CREATE`, `SALES_VIEW`, plus legacy sales permissions.
- Messaging: `MESSAGING_USE`, `MESSAGING_MANAGE`, with combinations such as `MESSAGING_USE + SALES_CREATE` and `MESSAGING_USE + ORDERS_MANAGE`.
- Membership: `USERS_VIEW`, `USERS_MANAGE`.

**OPEN:** determine canonical permission engine mode (shadow/enforce) per environment, legacy guard behavior, decorator combination semantics (AND/OR), and effective permission results for each role.

### 3.3 Context resolution at controller boundary

The inspected business controllers commonly inject `BusinessContextService` and resolve company/business context from the authenticated user before calling service methods. This is positive evidence of server-derived tenant context.

**OPEN:** verify every route, including optional/anonymous flows, webhooks, gateway handlers and background jobs. Confirm no tenant identifier is accepted as an authoritative client-controlled value.

## 4. Important endpoint families observed

| Domain | Read operations | State-changing operations | Permission examples |
|---|---|---|---|
| Cash | status, shift candidates, movements | open, manual movement, cash count, authorize count, close | CASH_VIEW / CASH_OPEN / CASH_CLOSE |
| Customers | list, get | create, update | CUSTOMERS_VIEW / CUSTOMER_WRITE |
| Returns | list, settings, get | create, update settings, authorize, receive, refund, cancel, reject, exchange | RETURNS_VIEW / REFUNDS_MANAGE / RETURNS_RECEIVE / PAYMENTS_REFUND |
| Inventory | stock, batches, product movements, opening sheet, count sheet, alerts | adjustment, opening stock, count | INVENTORY_VIEW / INVENTORY_ADJUST |
| Membership | role catalog, team list, pending handover | suspend, reactivate, change role, handover, removal, role delegation | USERS_VIEW / USERS_MANAGE |
| Orders | list, board, deliveries, couriers, owed payouts, get | pause, update status, assign courier, cancel | ORDERS_VIEW / ORDERS_MANAGE / ORDER_STATUS_CHANGE / ORDER_CANCEL |
| Delivery | own deliveries | depart, position, deliver, mark undelivered | DELIVERIES_OWN |
| Payments | detail, list, refund status, analytics | create intent, confirm, refund, retry, cancel, provider webhooks | PAYMENTS_VIEW / PAYMENTS_REGISTER / PAYMENTS_REFUND |
| Purchases | suppliers, purchases, purchase detail, payments, returns | create/update supplier, create/issue purchase, receive, register supplier payment, supplier return | PURCHASES_VIEW / PURCHASES_MANAGE |
| Sales | products, quote, list, detail, receipt | create sale, register sale payment | CATALOG_VIEW / SALES_CREATE / SALES_VIEW |
| Messaging | conversations, unread, contacts, messages, associations, cart, receipts | create conversation/message/order, edit/delete message, attachments, reactions, participants, quick replies | MESSAGING_USE / MESSAGING_MANAGE |

## 5. Review priorities

1. **Permission semantics:** verify how `@CanonicalPermission` and `@RequirePermission` compose and whether all routes are covered by the intended global guards.
2. **Payment webhook trust boundary:** inspect webhook signature validation, event replay/idempotency, tenant resolution and route permission bypass rules. Controller decorators alone are insufficient evidence.
3. **Tenant context coverage:** trace every controller method to context resolver and verify service query predicates/factory scoping.
4. **Sensitive cash operations:** verify who may open/close/count cash and who may authorize another operator's count; inspect separation-of-duties rules.
5. **Returns/refunds:** verify state transition invariants and separation between return authorization, goods receipt and refund execution.
6. **Messaging state-changing routes:** inspect per-route permission coverage, rate limits, upload validation and business context in gateway handlers.
7. **Membership management:** verify actor membership/role and target membership belong to the same Business and that role delegation cannot elevate beyond actor authority.

## 6. Next validation steps

- Inspect global guard registration and the implementation of canonical/legacy permission guards.
- Inspect module wiring and all route/controller files for the remaining domains.
- Build an endpoint test matrix with allowed/denied roles and cross-tenant negative cases.
- Verify webhook signature/idempotency and gateway authentication separately.
- Keep API/authorization changes out of the React 19 / React Router 8 framework migration unless a blocking compatibility defect is independently demonstrated.

## 7. Source files inspected

`cash-register/cash-register.controller.ts`, `customers/customers.controller.ts`, `devoluciones/devoluciones.controller.ts`, `inventory/inventory.controller.ts`, `membership/membership.controller.ts`, `messaging/messaging.controller.ts`, `messaging/messaging-inbox.controller.ts`, `orders/orders.controller.ts`, `orders/deliveries.controller.ts`, `payments/payment.controller.ts`, `payments/payments.controller.ts`, `purchases/purchases.controller.ts`, `sales/sales.controller.ts`.
