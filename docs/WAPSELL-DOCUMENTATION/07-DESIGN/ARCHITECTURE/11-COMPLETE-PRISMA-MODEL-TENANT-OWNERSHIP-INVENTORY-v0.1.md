# Complete Prisma model inventory — tenant scope, relations and provisional ownership

- Document ID: WPS-ARCH-DATA-003
- Version: 0.1
- Status: Draft — schema-derived inventory, ownership provisional
- Repository/ref: `fmonfasani/wapsell` / `migration/react19-rr8-stage-b-lazy-route-discovery-20261206`
- Commit inspected: `f5243b85b73f3550069a289d0717c83c1e055c4c`
- Source: `apps/api/prisma/schema.prisma`
- Extraction: 106 model blocks parsed directly from Prisma schema; 33 enums exist in the same schema.

## 1. Executive summary

| Direct field classification | Models |
|---|---:|
| `empresaId` only | 73 |
| `businessId` only | 19 |
| Both `empresaId` and `businessId` | 0 |
| `userId` but neither tenant field | 1 |
| None of these direct fields | 13 |
| **Total** | **106** |

Important correction/clarification: the earlier inventory's “14 models without empresaId/businessId” includes one model with `userId` (`Comprador`). In this detailed extraction, 13 models have none of the three direct fields; one has only `userId`. Models without a direct tenant field are **not automatically global**: scope may be inherited through a parent relation or intentionally global and must be verified.

No model declares both direct `empresaId` and `businessId` fields in this schema snapshot.

## 2. Full model-by-model inventory

The “relations” and “constraints” columns are abbreviated for readability; the source schema remains authoritative. Constraints list only model-level `@@unique`, `@@index`, and `@@id` declarations. Field-level `@id`, `@unique`, indexes and relation details must be consulted in the schema for exact semantics.

| Model | Direct scope fields | Provisional domain owner | Relations (sample) | Model constraints (sample) |
|---|---|---|---|---|
| `AperturaCaja` | empresaId | Cash management | Caja Caja @relation(fields: [empresaId, cajaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Usuario Usuario @relation(fields: [empresaId, usuarioId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@unique([empresaId, id]) |
| `AplicacionPago` | empresaId | Payments / receivables | Deuda Deuda @relation(fields: [empresaId, deudaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Pago Pago @relation(fields: [empresaId, pagoId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@unique([pagoId, deudaId]) |
| `ArqueoCaja` | empresaId | Cash management | AperturaCaja AperturaCaja @relation(fields: [empresaId, aperturaCajaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Autorizacion Autorizacion? @relation(fields: [empresaId, autorizacionId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +3 more | — |
| `Attachment` | businessId | Messaging | Message Message @relation(fields: [messageId, businessId], references: [id, businessId], onDelete: Restrict, onUpdate: Restrict) | @@index([messageId, deletedAt]); @@index([storageKey]) |
| `AuditLog` | empresaId | Audit | Autorizacion Autorizacion? @relation(fields: [empresaId, autorizacionId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Empresa Empresa @relation(fields: [empresaId], references: [id]); +2 more | — |
| `Autorizacion` | empresaId | Identity & authorization | Usuario Usuario @relation(fields: [empresaId, autorizadorId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Empresa Empresa @relation(fields: [empresaId], references: [id]) | @@unique([empresaId, id]) |
| `Caja` | empresaId | Cash management | Empresa Empresa @relation(fields: [empresaId], references: [id]) | @@unique([empresaId, id]) |
| `CapabilityDefinition` | No direct tenant field | Identity & authorization | — | — |
| `CapabilityGrant` | businessId | Identity & authorization | CapabilityDefinition CapabilityDefinition @relation(fields: [capabilityDefId], references: [id]); RoleGrant RoleGrant @relation(fields: [businessId, roleGrantId], references: [businessId, id], onDelete: Cascade, onUpdate: Restrict) | @@unique([roleGrantId, capabilityDefId]); @@index([roleGrantId]) |
| `Cart` | businessId | Storefront / customer account | Empresa Empresa @relation(fields: [businessId], references: [id]); Cliente Cliente @relation(fields: [customerId, businessId], references: [id, empresaId], onDelete: Restrict, onUpdate: Restrict) | @@unique([customerId, businessId]); @@unique([businessId, id]); @@index([businessId, customerId]) |
| `CartItem` | businessId | Storefront / customer account | Cart Cart @relation(fields: [businessId, cartId], references: [businessId, id], onDelete: Cascade, onUpdate: Restrict); Producto Producto @relation(fields: [businessId, productoId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@unique([cartId, productoId]); @@index([cartId]) |
| `CierreCaja` | empresaId | Cash management | AperturaCaja AperturaCaja @relation(fields: [empresaId, aperturaCajaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Usuario Usuario @relation(fields: [empresaId, usuarioId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@unique([empresaId, aperturaCajaId]) |
| `Cliente` | empresaId | Customer / CRM | Empresa Empresa @relation(fields: [empresaId], references: [id]); EmailPreference EmailPreference? @relation("EmailPreference_cliente"); +1 more | @@unique([empresaId, email]); @@unique([empresaId, compradorId]); @@unique([id, empresaId]) |
| `Compra` | empresaId | Procurement | Empresa Empresa @relation(fields: [empresaId], references: [id]); Proveedor Proveedor @relation(fields: [empresaId, proveedorId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +1 more | @@unique([empresaId, id]) |
| `CompraItem` | empresaId | Procurement | Compra Compra @relation(fields: [empresaId, compraId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Producto Producto @relation(fields: [empresaId, productoId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | — |
| `Conversation` | businessId | Messaging | Empresa Empresa @relation(fields: [businessId], references: [id]); Assignee Membership? @relation("ConversationAssignee", fields: [assignedUserId, businessId], references: [userId, businessId], onDelete: Restrict, onUpdate: Restrict) | @@unique([id, businessId]); @@index([businessId, assignedUserId]); @@index([businessId, deletedAt]); +1 more |
| `ConversationAssociation` | businessId | Messaging | Conversation Conversation @relation(fields: [conversationId, businessId], references: [id, businessId], onDelete: Restrict, onUpdate: Restrict) | @@index([businessId, conversationId, active]); @@index([businessId, entityType, entityId]) |
| `ConversationParticipant` | businessId | Messaging | Conversation Conversation @relation(fields: [conversationId, businessId], references: [id, businessId], onDelete: Restrict, onUpdate: Restrict); Cliente Cliente? @relation(fields: [customerId, businessId], references: [id, empresaId], onDelete: Restrict, onUpdate: Restrict); +1 more | @@unique([id, businessId]); @@index([businessId, customerId]); @@index([businessId, userId]); +2 more |
| `ConversationPreference` | businessId | Messaging | Conversation Conversation @relation(fields: [conversationId, businessId], references: [id, businessId], onDelete: Restrict, onUpdate: Restrict); Membership Membership @relation(fields: [userId, businessId], references: [userId, businessId], onDelete: Restrict, onUpdate: Restrict) | @@unique([conversationId, userId]); @@index([businessId, userId]) |
| `CustomerLabel` | businessId | Messaging | Empresa Empresa @relation(fields: [businessId], references: [id]) | @@unique([id, businessId]); @@unique([businessId, nombre]) |
| `CustomerLabelAssignment` | businessId | Messaging | CustomerLabel CustomerLabel @relation(fields: [labelId, businessId], references: [id, businessId], onDelete: Restrict, onUpdate: Restrict); Cliente Cliente @relation(fields: [customerId, businessId], references: [id, empresaId], onDelete: Restrict, onUpdate: Restrict) | @@unique([labelId, customerId]); @@index([businessId, customerId]) |
| `ConversationReadState` | businessId | Messaging | ConversationParticipant ConversationParticipant @relation(fields: [participantId, businessId], references: [id, businessId], onDelete: Cascade, onUpdate: Restrict) | @@unique([participantId, businessId]); @@index([businessId]) |
| `CuentaCorriente` | empresaId | Payments / receivables | Cliente Cliente @relation(fields: [clienteId, empresaId], references: [id, empresaId], onDelete: Restrict, onUpdate: Restrict); Empresa Empresa @relation(fields: [empresaId], references: [id]) | @@unique([empresaId, clienteId]); @@unique([empresaId, id]) |
| `Deuda` | empresaId | Payments / receivables | Cliente Cliente @relation(fields: [clienteId, empresaId], references: [id, empresaId], onDelete: Restrict, onUpdate: Restrict); CuentaCorriente CuentaCorriente? @relation(fields: [empresaId, cuentaCorrienteId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +2 more | @@unique([empresaId, id]) |
| `DevolucionCliente` | empresaId | Sales returns | Cliente Cliente @relation(fields: [clienteId, empresaId], references: [id, empresaId], onDelete: Restrict, onUpdate: Restrict); Empresa Empresa @relation(fields: [empresaId], references: [id]); +2 more | @@unique([empresaId, numeroDevolucion]); @@unique([empresaId, id]); @@index([empresaId, estado]); +4 more |
| `DevolucionClienteItem` | empresaId | Sales returns | DevolucionCliente DevolucionCliente @relation(fields: [empresaId, devolucionClienteId], references: [empresaId, id], onDelete: Cascade, onUpdate: Restrict); VentaItem VentaItem @relation(fields: [empresaId, ventaItemId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +1 more | @@unique([devolucionClienteId, ventaItemId]); @@index([devolucionClienteId]); @@index([ventaItemId]) |
| `Reembolso` | empresaId | Payments / receivables | DevolucionCliente DevolucionCliente @relation(fields: [empresaId, devolucionClienteId], references: [empresaId, id], onDelete: Cascade, onUpdate: Restrict); Empresa Empresa @relation(fields: [empresaId], references: [id]) | @@unique([empresaId, devolucionClienteId]); @@index([empresaId, estado]); @@index([empresaId, createdAt]); +1 more |
| `DevolucionProveedor` | empresaId | Procurement | Compra Compra @relation(fields: [empresaId, compraId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Empresa Empresa @relation(fields: [empresaId], references: [id]); +2 more | @@unique([empresaId, id]) |
| `DevolucionProveedorItem` | empresaId | Procurement | DevolucionProveedor DevolucionProveedor @relation(fields: [empresaId, devolucionId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Lote Lote? @relation(fields: [empresaId, loteId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +1 more | — |
| `DocumentoLegajo` | empresaId | Customer / CRM | Legajo Legajo @relation(fields: [empresaId, legajoId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | — |
| `Empresa` | No direct tenant field | Business / identity | — | — |
| `AnalyticsEvent` | empresaId | Analytics / observability | Empresa Empresa @relation(fields: [empresaId], references: [id]) | @@index([empresaId, eventType, timestamp]); @@index([empresaId, userId, timestamp]); @@index([sessionId]) |
| `AnalyticsAggregation` | empresaId | Analytics / observability | Empresa Empresa @relation(fields: [empresaId], references: [id]) | @@unique([empresaId, period, periodStart, eventType, eventName]); @@index([empresaId, period, periodStart]) |
| `AnalyticsDashboard` | empresaId | Analytics / observability | Empresa Empresa @relation(fields: [empresaId], references: [id]) | @@index([empresaId]) |
| `Entrega` | empresaId | Orders & delivery | Empresa Empresa @relation(fields: [empresaId], references: [id]); Pedido Pedido @relation(fields: [empresaId, pedidoId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +2 more | @@unique([empresaId, pedidoId]) |
| `Familia` | empresaId | Catalog & pricing | Empresa Empresa @relation(fields: [empresaId], references: [id]) | @@unique([empresaId, nombre]); @@unique([empresaId, prefijo]); @@unique([empresaId, id]) |
| `Invitacion` | empresaId | Business / identity | Empresa Empresa @relation(fields: [empresaId], references: [id]); Usuario Usuario @relation(fields: [empresaId, invitadoPorId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | — |
| `Legajo` | empresaId | Customer / CRM | Cliente Cliente? @relation(fields: [clienteId, empresaId], references: [id, empresaId], onDelete: Restrict, onUpdate: Restrict); Usuario Usuario? @relation(fields: [empresaId, usuarioId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@unique([empresaId, id]); @@unique([empresaId, usuarioId]); @@unique([clienteId, empresaId]) |
| `Lote` | empresaId | Inventory | Empresa Empresa @relation(fields: [empresaId], references: [id]); Producto Producto @relation(fields: [empresaId, productoId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +1 more | @@unique([productoId, numeroLote, empresaId]); @@unique([empresaId, id]); @@index([ubicacionId]) |
| `Membership` | businessId | Business / identity | Empresa Empresa @relation(fields: [businessId], references: [id]); User User @relation(fields: [userId], references: [id]); +1 more | @@unique([userId, businessId]); @@unique([businessId, id]); @@index([businessId, userId]) |
| `Message` | businessId | Messaging | Cliente Cliente? @relation(fields: [authorCustomerId, businessId], references: [id, empresaId], onDelete: Restrict, onUpdate: Restrict); Membership Membership? @relation(fields: [authorUserId, businessId], references: [userId, businessId], onDelete: Restrict, onUpdate: Restrict); +1 more | @@unique([conversationId, clientMessageId, authorCustomerId]); @@unique([conversationId, clientMessageId, authorUserId]); @@unique([conversationId, sequence]); +3 more |
| `MessageReadReceipt` | businessId | Messaging | Empresa Empresa @relation(fields: [businessId], references: [id]); Cliente Cliente? @relation(fields: [customerId, businessId], references: [id, empresaId], onDelete: Restrict, onUpdate: Restrict); +2 more | @@unique([messageId, customerId]); @@unique([messageId, userId]); @@index([businessId, customerId]); +2 more |
| `MessagingReadPreference` | businessId | Messaging | Empresa Empresa @relation(fields: [businessId], references: [id]); Cliente Cliente? @relation(fields: [customerId, businessId], references: [id, empresaId], onDelete: Restrict, onUpdate: Restrict); +1 more | @@unique([customerId, businessId]); @@unique([userId, businessId]); @@index([businessId, customerId]); +1 more |
| `MovimientoCaja` | empresaId | Cash management | AperturaCaja AperturaCaja? @relation(fields: [empresaId, aperturaCajaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Caja Caja @relation(fields: [empresaId, cajaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +1 more | — |
| `MovimientoStock` | empresaId | Inventory | Empresa Empresa @relation(fields: [empresaId], references: [id]); Lote Lote? @relation(fields: [empresaId, loteId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +3 more | — |
| `Notificacion` | empresaId | Communications | Empresa Empresa @relation(fields: [empresaId], references: [id]); Pedido Pedido? @relation(fields: [empresaId, pedidoId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | — |
| `Pago` | empresaId | Payments / receivables | CuentaCorriente CuentaCorriente? @relation(fields: [empresaId, deudaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Empresa Empresa @relation(fields: [empresaId], references: [id]); +3 more | @@unique([empresaId, id]); @@unique([empresaId, idempotencyKey]) |
| `PagoProveedor` | empresaId | Payments / receivables | Compra Compra @relation(fields: [empresaId, compraId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Empresa Empresa @relation(fields: [empresaId], references: [id]); +2 more | — |
| `Pedido` | empresaId | Orders & delivery | Cliente Cliente @relation(fields: [clienteId, empresaId], references: [id, empresaId], onDelete: Restrict, onUpdate: Restrict); Empresa Empresa @relation(fields: [empresaId], references: [id]); +3 more | @@unique([empresaId, id]); @@unique([empresaId, numero]); @@index([estado, aceptarAntes]); +1 more |
| `PosicionRepartidor` | empresaId | Orders & delivery | Empresa Empresa @relation(fields: [empresaId], references: [id]); Pedido Pedido @relation(fields: [empresaId, pedidoId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +1 more | @@unique([empresaId, id]); @@index([empresaId, pedidoId, createdAt]); @@index([createdAt]) |
| `PagoRepartidor` | empresaId | Orders & delivery | Empresa Empresa @relation(fields: [empresaId], references: [id]); Repartidor Usuario @relation(fields: [empresaId, repartidorId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@unique([empresaId, id]); @@index([empresaId, repartidorId]) |
| `PedidoItem` | empresaId | Orders & delivery | Oferta Oferta? @relation(fields: [empresaId, ofertaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Pedido Pedido @relation(fields: [empresaId, pedidoId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +2 more | — |
| `Permiso` | No direct tenant field | Identity & authorization | — | — |
| `Presentacion` | empresaId | Catalog & pricing | Empresa Empresa @relation(fields: [empresaId], references: [id]); Producto Producto @relation(fields: [empresaId, productoId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@unique([productoId, nombre]) |
| `Producto` | empresaId | Catalog & pricing | Empresa Empresa @relation(fields: [empresaId], references: [id]); Familia Familia @relation(fields: [empresaId, familiaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +3 more | @@unique([empresaId, codigoInterno]); @@unique([empresaId, id]) |
| `Oferta` | empresaId | Catalog & pricing | Empresa Empresa @relation(fields: [empresaId], references: [id], onDelete: Restrict, onUpdate: Restrict); Familia Familia? @relation(fields: [empresaId, familiaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@unique([empresaId, id]); @@index([empresaId, hasta]) |
| `OfertaProducto` | empresaId | Catalog & pricing | Empresa Empresa @relation(fields: [empresaId], references: [id], onDelete: Restrict, onUpdate: Restrict); Oferta Oferta @relation(fields: [empresaId, ofertaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +1 more | @@unique([ofertaId, productoId]); @@index([productoId]) |
| `ProductoFoto` | empresaId | Catalog & pricing | Empresa Empresa @relation(fields: [empresaId], references: [id]); Producto Producto @relation(fields: [empresaId, productoId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@index([empresaId, productoId, orden]) |
| `ProductoProveedor` | empresaId | Procurement | Empresa Empresa @relation(fields: [empresaId], references: [id]); Producto Producto @relation(fields: [empresaId, productoId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +1 more | @@unique([productoId, proveedorId]) |
| `Proveedor` | empresaId | Procurement | Empresa Empresa @relation(fields: [empresaId], references: [id]) | @@unique([empresaId, nombre]); @@unique([empresaId, id]) |
| `Reaction` | businessId | Messaging | Message Message @relation(fields: [messageId, businessId], references: [id, businessId], onDelete: Restrict, onUpdate: Restrict); User User? @relation(fields: [userId], references: [id], onDelete: Restrict, onUpdate: Cascade); +1 more | @@unique([messageId, userId]); @@unique([messageId, customerId]); @@index([userId, messageId]); +1 more |
| `MessageStar` | businessId | Messaging | Message Message @relation(fields: [messageId, businessId], references: [id, businessId], onDelete: Restrict, onUpdate: Restrict); Membership Membership @relation(fields: [userId, businessId], references: [userId, businessId], onDelete: Restrict, onUpdate: Restrict) | @@unique([messageId, userId]); @@index([businessId, userId, createdAt]) |
| `RecepcionCompra` | empresaId | Procurement | Compra Compra @relation(fields: [empresaId, compraId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Empresa Empresa @relation(fields: [empresaId], references: [id]); +1 more | @@unique([empresaId, id]) |
| `ReglaFidelizacion` | empresaId | Loyalty | Empresa Empresa @relation(fields: [empresaId], references: [id]); Familia Familia? @relation(fields: [empresaId, familiaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +3 more | @@unique([empresaId, id]) |
| `RoleCapability` | No direct tenant field | Identity & authorization | CapabilityDefinition CapabilityDefinition @relation(fields: [capabilityDefId], references: [id]); RoleTemplate RoleTemplate @relation(fields: [roleTemplateId], references: [id], onDelete: Cascade) | @@unique([roleTemplateId, capabilityDefId]); @@index([roleTemplateId]) |
| `RoleGrant` | businessId | Identity & authorization | Membership Membership @relation(fields: [businessId, membershipId], references: [businessId, id], onDelete: Cascade, onUpdate: Restrict); RoleTemplate RoleTemplate @relation(fields: [roleTemplateId], references: [id]) | @@unique([businessId, id]); @@unique([businessId, membershipId]); @@index([membershipId]) |
| `RoleTemplate` | empresaId | Identity & authorization | — | — |
| `Subfamilia` | empresaId | Catalog & pricing | Empresa Empresa @relation(fields: [empresaId], references: [id]); Familia Familia @relation(fields: [empresaId, familiaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@unique([familiaId, nombre]); @@unique([familiaId, prefijo]); @@unique([empresaId, id]) |
| `Subtipo` | empresaId | Catalog & pricing | Empresa Empresa @relation(fields: [empresaId], references: [id]); Tipo Tipo @relation(fields: [empresaId, tipoId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@unique([tipoId, nombre]); @@unique([tipoId, prefijo]); @@unique([empresaId, id]) |
| `Tipo` | empresaId | Catalog & pricing | Empresa Empresa @relation(fields: [empresaId], references: [id]); Subfamilia Subfamilia @relation(fields: [empresaId, subfamiliaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@unique([subfamiliaId, nombre]); @@unique([subfamiliaId, prefijo]); @@unique([empresaId, id]) |
| `Ubicacion` | empresaId | Inventory | Empresa Empresa @relation(fields: [empresaId], references: [id], onDelete: Cascade) | @@unique([empresaId, id]); @@unique([empresaId, nombre]) |
| `User` | No direct tenant field | Business / identity | — | — |
| `Usuario` | empresaId | Business / identity | ArqueoCaja_ArqueoCaja_usuarioEntranteIdToUsuario ArqueoCaja[] @relation("ArqueoCaja_usuarioEntranteIdToUsuario"); ArqueoCaja_ArqueoCaja_usuarioIdToUsuario ArqueoCaja[] @relation("ArqueoCaja_usuarioIdToUsuario"); +7 more | @@unique([empresaId, id]) |
| `NotificationPreference` | empresaId | Communications | Usuario Usuario @relation(fields: [empresaId, usuarioId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Empresa Empresa @relation(fields: [empresaId], references: [id]) | @@unique([usuarioId, empresaId]); @@index([empresaId, usuarioId]) |
| `NotificationDigest` | empresaId | Communications | Usuario Usuario @relation(fields: [empresaId, usuarioId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Empresa Empresa @relation(fields: [empresaId], references: [id]) | @@index([empresaId, usuarioId, period]); @@index([usuarioId, sentAt]) |
| `UserEmpresa` | empresaId | Business / identity | Usuario Usuario @relation(fields: [empresaId, usuarioId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Empresa Empresa @relation(fields: [empresaId], references: [id], onDelete: Cascade) | @@unique([usuarioId, empresaId]); @@index([usuarioId]); @@index([empresaId]) |
| `PasswordResetToken` | No direct tenant field | Business / identity | Usuario Usuario @relation(fields: [usuarioId], references: [id], onDelete: Cascade) | @@index([usuarioId, createdAt]) |
| `UsuarioPermiso` | empresaId | Identity & authorization | Permiso Permiso @relation(fields: [permisoId], references: [id]); Usuario Usuario @relation(fields: [empresaId, usuarioId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@unique([usuarioId, permisoId]) |
| `Venta` | empresaId | Sales / POS | Cliente Cliente? @relation(fields: [clienteId, empresaId], references: [id, empresaId], onDelete: Restrict, onUpdate: Restrict); Empresa Empresa @relation(fields: [empresaId], references: [id]); +2 more | @@unique([empresaId, id]); @@unique([empresaId, pedidoId]); @@index([empresaId, numero]) |
| `VentaItem` | empresaId | Sales / POS | Oferta Oferta? @relation(fields: [empresaId, ofertaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Producto Producto @relation(fields: [empresaId, productoId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +2 more | @@unique([empresaId, id]) |
| `CheckoutPedido` | empresaId | Storefront / customer account | Empresa Empresa @relation(fields: [empresaId], references: [id]); Cliente Cliente @relation(fields: [clienteId, empresaId], references: [id, empresaId], onDelete: Restrict, onUpdate: Restrict); +1 more | @@unique([empresaId, id]); @@unique([empresaId, pedidoId]); @@index([estado, venceAt]) |
| `ReembolsoPedido` | empresaId | Payments / receivables | Empresa Empresa @relation(fields: [empresaId], references: [id]); Pedido Pedido @relation(fields: [empresaId, pedidoId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +1 more | @@unique([empresaId, id]); @@unique([empresaId, pagoId]); @@index([estado, proximoIntento]) |
| `PhoneNumber` | empresaId | Customer / CRM | Usuario Usuario? @relation(fields: [empresaId, usuarioId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); Cliente Cliente? @relation(fields: [clienteId, empresaId], references: [id, empresaId], onDelete: Restrict, onUpdate: Restrict); +1 more | @@unique([empresaId, phoneNumber]); @@unique([empresaId, id]); @@index([usuarioId]); +2 more |
| `OTPSession` | empresaId | Customer / CRM | phoneNumber PhoneNumber @relation(fields: [empresaId, phoneNumberId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@index([phoneNumberId]); @@index([expiresAt]) |
| `SMSLog` | empresaId | Communications | phoneNumber PhoneNumber @relation(fields: [empresaId, phoneNumberId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@index([phoneNumberId]); @@index([status]); @@index([createdAt]); +1 more |
| `SMSAlert` | empresaId | Communications | Empresa Empresa @relation(fields: [empresaId], references: [id]); Usuario Usuario? @relation(fields: [empresaId, usuarioId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +2 more | @@index([empresaId]); @@index([usuarioId]); @@index([clienteId]) |
| `EmailTemplate` | empresaId | Communications | Empresa Empresa @relation(fields: [empresaId], references: [id], onDelete: Cascade) | @@unique([empresaId, nombre, versionActual]); @@unique([empresaId, id]); @@index([empresaId, tipo, activo]) |
| `EmailLog` | empresaId | Communications | Empresa Empresa @relation(fields: [empresaId], references: [id], onDelete: Cascade); EmailTemplate EmailTemplate? @relation(fields: [empresaId, templateId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@index([empresaId, destinatario, createdAt]); @@index([empresaId, tipoReferencia, idReferencia]); @@index([proveedor, providerMessageId]); +1 more |
| `EmailPreference` | empresaId | Communications | Empresa Empresa @relation(fields: [empresaId], references: [id], onDelete: Cascade); Usuario Usuario? @relation("EmailPreference_usuario", fields: [empresaId, usuarioId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict); +1 more | @@unique([empresaId, email]); @@unique([empresaId, usuarioId]); @@unique([clienteId, empresaId]); +2 more |
| `EmailCampaign` | empresaId | Communications | Empresa Empresa @relation(fields: [empresaId], references: [id], onDelete: Cascade); EmailTemplate EmailTemplate @relation(fields: [empresaId, templateId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@index([empresaId, estadio]); @@index([empresaId, programadaPara]); @@index([empresaId, iniciadaEn]) |
| `Payment` | empresaId | Payments / receivables | empresa Empresa @relation(fields: [empresaId], references: [id], onDelete: Restrict); venta Venta @relation(fields: [empresaId, ventaId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@unique([empresaId, id]); @@index([empresaId, estado]); @@index([ventaId]); +1 more |
| `PaymentIntent` | empresaId | Payments / receivables | empresa Empresa @relation(fields: [empresaId], references: [id], onDelete: Restrict); payment Payment @relation(fields: [empresaId, paymentId], references: [empresaId, id], onDelete: Cascade, onUpdate: Restrict) | @@index([empresaId, expiresAt]); @@index([paymentId]) |
| `PaymentWebhook` | empresaId | Payments / receivables | empresa Empresa @relation(fields: [empresaId], references: [id], onDelete: Restrict) | @@index([empresaId, processed]); @@index([empresaId, createdAt]) |
| `Refund` | empresaId | Payments / receivables | empresa Empresa @relation(fields: [empresaId], references: [id], onDelete: Restrict); payment Payment @relation(fields: [empresaId, paymentId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@index([empresaId, estado]); @@index([paymentId]) |
| `MfaFactor` | No direct tenant field | Business / identity | Usuario Usuario @relation(fields: [usuarioId], references: [id], onDelete: Cascade) | — |
| `Comprador` | userId only | Storefront / customer account | User User? @relation(fields: [userId], references: [id], onDelete: SetNull, onUpdate: Cascade) | — |
| `CompradorDireccion` | No direct tenant field | Storefront / customer account | Comprador Comprador @relation(fields: [compradorId], references: [id], onDelete: Cascade) | @@index([compradorId]) |
| `CompradorFavorito` | No direct tenant field | Storefront / customer account | Comprador Comprador @relation(fields: [compradorId], references: [id], onDelete: Cascade); Producto Producto @relation(fields: [productoId], references: [id], onDelete: Cascade) | @@id([compradorId, productoId]); @@index([productoId]) |
| `BusquedaDiaria` | No direct tenant field | Storefront / customer account | — | @@id([dia, termino]) |
| `CompradorToken` | No direct tenant field | Storefront / customer account | Comprador Comprador @relation(fields: [compradorId], references: [id], onDelete: Cascade) | @@index([compradorId, tipo]) |
| `PushSubscription` | businessId | Communications | Membership Membership? @relation(fields: [userId, businessId], references: [userId, businessId], onDelete: Restrict, onUpdate: Restrict); Cliente Cliente? @relation(fields: [customerId, businessId], references: [id, empresaId], onDelete: Restrict, onUpdate: Restrict) | @@unique([businessId, endpoint]); @@index([businessId, userId]); @@index([businessId, customerId]) |
| `PerformanceMinute` | No direct tenant field | Analytics / observability | — | — |
| `DesignTokenVersion` | No direct tenant field | Platform design system | — | — |
| `RolNegocio` | empresaId | Identity & authorization | Empresa Empresa @relation(fields: [empresaId], references: [id]) | @@unique([empresaId, codigo]); @@unique([empresaId, id]) |
| `RolNegocioPermiso` | empresaId | Identity & authorization | Rol RolNegocio @relation(fields: [empresaId, rolId], references: [empresaId, id], onDelete: Restrict, onUpdate: Restrict) | @@id([rolId, permiso]); @@index([empresaId]) |
| `PedidoWapsell` | empresaId | Orders & delivery | Empresa Empresa @relation(fields: [empresaId], references: [id]) | @@unique([empresaId, id]); @@index([estado, createdAt]) |

## 3. Interpretation and risk

### 3.1 Direct tenant fields are mixed across generations
The schema contains a large legacy `empresaId` family and a smaller canonical `businessId` family. They are not simply interchangeable labels: some relations explicitly reference composite keys such as `[businessId, id]` or `[empresaId, id]`. Any future canonicalization requires relation-by-relation mapping, compatibility planning and data validation.

### 3.2 User identity is not business ownership
Models with `userId` but no tenant key need separate treatment. For example, the schema has globally identified `User` and business-scoped `Membership`; a user can be global while membership is tenant-bound. A direct `userId` field by itself does not prove a model is global or safe to query without authorization.

### 3.3 Tenant inheritance
For models with no direct tenant field, inspect relation paths before assigning global status. Examples include child records that point to a tenant-owned parent, identity/security records that point to a global or legacy identity, and platform-wide reference/configuration tables. This inventory does not automatically classify inherited scope.

### 3.4 Constraint review
Composite uniqueness is a critical tenant-isolation mechanism where records use tenant-scoped IDs. Some models use global single-column identifiers plus composite uniqueness for tenant-safe relations; others have model-level unique constraints that omit the tenant key. Those constraints require explicit business semantics review before any changes.

## 4. Provisional ownership rules

- Ownership is inferred from naming and known service write paths, not encoded as a Prisma concept.
- Cross-domain models (audit, payment/refund, notifications, identity) may be consumed by many domains but still need one accountable owner.
- A domain may expose commands/read models without exposing direct Prisma access.
- BPMN must orchestrate domain-owned commands; it must not bypass these ownership boundaries by writing Prisma models directly.

## 5. Required follow-up validation

1. Map all service/controller/gateway read and write callsites to each model; this document does not claim complete service usage coverage.
2. For every model without direct tenant key, classify as global, tenant-inherited, or platform-scoped and document the relation path.
3. Review unique constraints and indexes against business invariants and tenant boundaries.
4. Inspect database migrations and PostgreSQL RLS policies; Prisma schema alone does not prove deployed DDL or runtime enforcement.
5. Add cross-tenant tests for each exposed endpoint and raw SQL path.
6. Approve separate ADRs for `User/Usuario`, `Membership/UserEmpresa`, and payment/refund family canonicalization before data changes.

## 6. Explicit non-goals

- No Prisma schema modification.
- No migration, rename, merge, backfill or data repair.
- No API/DTO/auth/session contract change.
- No production deployment.
- No change to the React 19 / React Router 8 upgrade scope.

## 7. Source
`apps/api/prisma/schema.prisma` at `migration/react19-rr8-stage-b-lazy-route-discovery-20261206`.
