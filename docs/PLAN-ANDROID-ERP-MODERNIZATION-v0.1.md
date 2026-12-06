# Wapsell — Plan de modernización del ERP Web y Android

**Versión:** 0.2  
**Estado:** APROBADO POR EL OWNER — 2026-12-05  
**Fecha:** 2026-12-05  
**Rama objetivo:** `migration/full-otrarondamas`  
**Baseline importado:** `3ca0f5ab4f689a483c0f4107b13cf64ba4245149`  
**Repositorio de origen:** `fmonfasani/otrarondamas` — `c07f1097d8f188ae2c811c41f15de4ceeeb6306b`

---

## 1. Objetivo

Modernizar y estabilizar Wapsell como ERP multi-tenant, con experiencia Web completa y una aplicación Android instalable que permita operar el ERP completo. La modernización debe reutilizar la implementación funcional existente, preservar contratos y datos, y avanzar mediante cambios pequeños, reversibles y verificables.

No se propone reconstruir el producto desde cero ni reemplazar el backend por una segunda plataforma.

## 2. Baseline comprobado por inspección estática

El snapshot importado contiene 2.744 paths en el árbol Git. La inspección identificó:

- Backend: `apps/api`, NestJS + Prisma + PostgreSQL, con módulos de identidad, Business Context, autorización, catálogo, ventas, pedidos, inventario, compras, caja, pagos, ARCA, devoluciones, mensajería, reportes y administración de plataforma.
- Frontend web: `apps/wapsell-remix`, Remix 2.15, React 18.3, TypeScript, TanStack Query, Socket.IO y Zod.
- Frontend web: 118 archivos de rutas y 84 archivos de test identificados por nombre.
- PWA existente: dos manifests (cliente y negocio), service worker manual en `public/sw.js` y registro desde `app/root.tsx`.
- Aplicación móvil separada: `apps/mobile`, React Native 0.73 / React 18.2. Su README describe principalmente flujos de cliente (catálogo, carrito, checkout, perfil e historial); no demuestra una app Android de ERP completo.
- Paquetes compartidos: `packages/design-system`, `packages/shared-types`, `packages/ui-kit`.
- API: 106 archivos de test identificados por nombre.
- CI: workflows separados para B3, B4, lint/typecheck, tests, post-merge, backup y deploy. El workflow de deploy está diseñado para producción desde `main`; no debe activarse desde esta rama de migración.
- La rama de migración no tiene ejecuciones de Actions registradas todavía. No se ejecutaron builds, tests ni lint en un entorno local durante esta auditoría.

**Limitación de evidencia:** este baseline es inventario Git + lectura de archivos. No equivale a build exitoso, pruebas ejecutadas ni validación de runtime.

## 3. Decisiones de alcance ya establecidas

1. Android debe ofrecer el ERP completo, no solamente la experiencia de cliente.
2. La experiencia primaria será la aplicación Web ERP adaptada a móvil e instalable en Android.
3. Offline será de consulta de información previamente almacenada; no se admitirán escrituras offline ni colas de ventas, pedidos, pagos o movimientos.
4. Backend, PostgreSQL y autorización server-side siguen siendo fuente de verdad.
5. No se introducirá una segunda base de datos de negocio.
6. Se preservará la identidad visual Wapsell existente.
7. La aplicación React Native existente se conserva; no se la convierte ni elimina como parte de esta fase.
8. La rama `main`, producción y los datos productivos quedan fuera de alcance hasta completar validación y obtener autorización de cutover.

## 4. Estrategia técnica

### 4.1 Web y frontend

- **Destino aprobado:** migrar el frontend ERP desde Remix v2 a **React 19 + React Router 8.x (Framework Mode)**. Esta es la dirección tecnológica objetivo, no una alternativa pendiente de decisión.
- Ejecutar la migración después de cerrar el baseline reproducible (G0) y estabilizar los bloqueos críticos de Fase 1. Preparar un spike/branch técnico para validar compatibilidad antes de integrar el cambio estructural.
- Auditar y migrar rutas, loaders/actions, SSR, sesiones, cookies, manejo de errores, navegación, formularios, hidratación y adaptadores de despliegue según la guía oficial de migración desde Remix v2.
- Alinear React DOM, Vite, Node.js, TypeScript y plugins con las versiones soportadas por React Router 8.x. Resolver peer dependencies y lockfiles de forma explícita; no fijar versiones incompatibles ni hacer upgrades masivos ajenos al objetivo.
- Mantener TypeScript estricto y reutilizar TanStack Query, Zod y los paquetes existentes cuando sean compatibles.
- Evitar sumar librerías que dupliquen capacidades actuales. Separar cambios de tooling de cambios funcionales.
- No migrar a Next.js ni reescribir el frontend desde cero.

### 4.2 PWA y Android

- Auditar el service worker actual, estrategias de caché, manifests, scope, rutas protegidas, actualización de versiones y tratamiento de errores de red.
- Definir PWA ERP como experiencia instalable para personal del negocio; no mezclarla accidentalmente con el manifest de cliente.
- Validar Android mediante Chrome y dispositivos reales.
- Evaluar Trusted Web Activity (TWA / Bubblewrap) después de estabilizar el origen HTTPS, manifest, service worker y navegación.
- Verificar Digital Asset Links, package ID, firma y publicación como entregables separados.

### 4.3 Offline de solo lectura

- Service worker: cachear shell y assets versionados; nunca cachear mutaciones ni respuestas autenticadas sensibles indiscriminadamente.
- IndexedDB: persistir únicamente datos de lectura previamente consultados y explícitamente permitidos.
- Aislar el almacenamiento por usuario y Business; limpiar en logout, cambio de cuenta o cambio de Business.
- Incluir versión de esquema, fecha de obtención y expiración.
- No almacenar tokens de autenticación en IndexedDB ni localStorage.
- Mostrar claramente antigüedad y estado offline de los datos.
- Las operaciones de escritura requieren conexión y validación del servidor.

### 4.4 Backend y datos

- No migrar NestJS, Prisma ni PostgreSQL como parte del primer bloque de frontend.
- No modificar schema ni ejecutar migraciones de base de datos durante la modernización inicial.
- Preservar DTOs, endpoints, eventos Socket.IO, autorización y semántica transaccional.
- Cualquier necesidad de cambio de contrato se documentará y aprobará antes de implementarse.

## 5. Fases de ejecución

### Fase 0 — Baseline reproducible

**Objetivo:** conocer el estado ejecutable real.

- Verificar Node/npm y versiones requeridas por cada aplicación.
- Instalar dependencias con lockfiles existentes.
- Ejecutar build, typecheck, lint y tests por workspace.
- Separar fallas preexistentes de regresiones.
- Verificar configuración Remix, Vitest, Playwright y Docker.
- Revisar workflows, branch filters, required checks y gates de producción.

**Entregables:** reporte de baseline con comandos, resultados, errores reproducibles y riesgos.

**Gate G0:** baseline reproducible o fallas clasificadas y priorizadas.

### Fase 1 — Estabilización frontend

- Corregir errores de compilación, tipos, lint y tests dentro del alcance.
- Corregir scripts de lint que modifiquen archivos automáticamente; los checks de CI deben ser read-only.
- Alinear dependencias y lockfiles sin upgrades masivos.
- Mejorar cobertura de rutas críticas: login/MFA, selección de Business, ventas, caja, inventario, pedidos, pagos y devoluciones.
- Verificar accesibilidad, responsive y manejo de errores.

**Gate G1:** build, typecheck, lint y suite relevante en verde; sin cambios de contrato no aprobados.

### Fase 1.5 — Migración de framework frontend (decisión aprobada)

- Migrar Remix v2 a React Router 8.x Framework Mode y React 19.
- Actualizar Node.js, Vite, React DOM, TypeScript y adaptadores únicamente hasta versiones compatibles requeridas.
- Migrar configuración de rutas, SSR, loaders/actions, sesiones, cookies, errores y build/deploy.
- Ejecutar pruebas de paridad funcional y regresión sobre login/MFA, selección de Business, ventas, caja, inventario, pedidos, pagos y devoluciones.
- Mantener intactos backend NestJS, contratos API, Prisma y schema PostgreSQL.

**Gate G1.5:** build, typecheck, lint, tests y E2E críticos en verde sobre React 19 + React Router 8; SSR y sesiones verificados; sin cambios de contrato ni regresiones de autorización.

### Fase 2 — PWA ERP robusta

- Separar claramente manifest de negocio y manifest de cliente.
- Auditar y corregir ciclo de vida del service worker.
- Definir caché segura y actualización sin servir bundles obsoletos incompatibles.
- Añadir estados online/offline y señalización de antigüedad de datos.
- Probar rutas profundas, autenticación, logout y cambio de Business.

**Gate G2:** PWA instalable y verificable sin regresiones de autenticación ni exposición de datos.

### Fase 3 — Offline read-only

- Implementar persistencia selectiva en IndexedDB.
- Definir allowlist de entidades y campos aptos para consulta offline.
- Aplicar TTL, versionado, límites de almacenamiento y limpieza por identidad/Business.
- Bloquear explícitamente toda escritura offline.
- Probar pérdida y recuperación de conectividad, expiración y cambio de cuenta.

**Gate G3:** ninguna mutación se ejecuta o encola offline; aislamiento y expiración verificados.

### Fase 4 — Android ERP

- Spike TWA/Bubblewrap sobre la PWA estable.
- Configurar Digital Asset Links y firma Android.
- Validar navegación, teclado, uploads, cámara/archivos cuando corresponda, notificaciones y sesiones.
- Ejecutar pruebas en dispositivos Android reales y diferentes tamaños.
- Preparar AAB y checklist de publicación; no publicar sin autorización.

**Gate G4:** ERP instalable y usable en Android con flujos críticos aprobados.

### Fase 5 — Endurecimiento y release candidate

- Ejecutar B3/B4, frontend quality, seguridad, E2E y regresión.
- Revisar performance, accesibilidad, observabilidad y recuperación.
- Documentar rollback, compatibilidad y procedimiento de despliegue.
- Generar release candidate y evidencia completa.

**Gate G5:** todos los checks obligatorios y pruebas de aceptación pasan; revisión de cambios y rollback completada.

### Fase 6 — Cutover controlado

Fuera de ejecución automática. Requiere autorización expresa del Owner.

- Acordar ventana y responsables.
- Confirmar backup y restore probado.
- Verificar dominio, TLS, secretos, monitoreo y health checks.
- Desplegar progresivamente y comprobar flujos críticos.
- Mantener rollback disponible.
- No retirar el sistema anterior hasta validar estabilidad.

## 6. Orden de prioridad

1. Seguridad, integridad de datos y autenticación.
2. Build/typecheck/lint/tests reproducibles.
3. Estabilización de flujos críticos y autenticación.
4. Migración aprobada a React 19 + React Router 8.x.
5. PWA ERP y responsive móvil.
6. Offline read-only.
7. TWA Android.
8. Optimización y mejoras no bloqueantes.

## 7. Exclusiones explícitas

- Rediseño funcional general del ERP.
- Reescritura completa de Remix o del backend.
- Migración destructiva de identidad, Membership o Business.
- Cambios de schema Prisma y migraciones productivas.
- Cambios en contratos API o eventos sin aprobación.
- Nuevas funcionalidades de negocio no necesarias para la modernización.
- Publicación en Play Store, cambio de dominio o cutover productivo sin autorización.
- Eliminación de la app React Native existente.

## 8. Criterios globales de aceptación

- La rama de modernización puede instalarse y construirse de forma reproducible.
- Los flujos críticos del ERP funcionan en Web y Android.
- La autorización y el aislamiento entre Businesses siguen siendo server-side y están cubiertos por pruebas.
- No hay escrituras offline ni operaciones financieras encoladas.
- Los datos offline tienen alcance, antigüedad y expiración visibles.
- La PWA se actualiza sin mezclar versiones incompatibles.
- Los gates CI/CD validan la rama sin habilitar despliegues productivos.
- Existe evidencia de pruebas, revisión de diff, rollback y compatibilidad.
- Producción no cambia hasta la autorización explícita del Owner.

## 9. Riesgos y dependencias

| Riesgo | Tratamiento |
|---|---|
| No existe baseline ejecutado en la rama importada | Ejecutar Fase 0 antes de cambios estructurales |
| Remix 2 / React 18 y toolchain requieren evaluación de compatibilidad | Spike antes de upgrades mayores |
| Service worker manual puede cachear rutas o datos inadecuados | Auditoría de seguridad antes de habilitar offline |
| Frontend y API se instalan con lockfiles/workspaces distintos | Documentar y reproducir instalaciones independientes |
| App React Native actual no equivale a ERP Android completo | Mantenerla fuera de alcance y usar PWA/TWA para ERP |
| Workflows no se ejecutan automáticamente en rama de migración | Incorporar validación segura para PR sin activar deploy |
| La documentación contiene artefactos históricos y estados divergentes | Aplicar autoridad de Owner Rulings, SPEC aprobada y evidencia de código |

## 10. Aprobación del Owner

El Owner aprobó el plan v0.1 el 2026-12-04 y autorizó las Fases 0 y 1. El 2026-12-05 aprobó explícitamente actualizar el objetivo del frontend a **React 19 + React Router 8.x (Framework Mode)** e incorporar una fase de migración dedicada, condicionada al cierre del baseline y la estabilización de los bloqueos críticos.

Decisiones aprobadas: ERP Android completo mediante PWA + TWA; React 19 + React Router 8.x como destino del frontend ERP; migración planificada desde Remix v2 mediante una fase controlada; offline de solo lectura; preservación de backend, contratos y schema; `main` y producción sin cambios hasta autorización expresa de cutover.

## 11. Aprobaciones solicitadas al Owner

Las decisiones de alcance de Fases 0 y 1 ya fueron aprobadas. Cualquier cambio de arquitectura, contrato, schema o cutover seguirá requiriendo aprobación específica:

1. **Estrategia Android:** ERP completo como PWA + TWA; conservar React Native para su alcance actual.
2. **Frontend:** React 19 + React Router 8.x Framework Mode como destino aprobado; migración controlada desde Remix v2 después de G0 y estabilización crítica de F1.
3. **Offline:** solo lectura, datos previamente consultados, sin mutaciones ni colas.
4. **Backend y datos:** preservar contratos y schema durante la modernización inicial.
5. **Gobierno:** trabajar en `migration/full-otrarondamas`; no tocar `main`, producción ni ejecutar cutover sin autorización específica.
6. **Gates:** Fases 0 y 1 mantienen su aprobación previa; la nueva Fase 1.5 queda aprobada en cuanto a objetivo y alcance, su ejecución debe respetar G0/G1 y G1.5.

**Estado final del documento:** aprobado para ejecutar Fases 0, 1 y la migración de frontend descrita en Fase 1.5, sujeta a sus gates. La aprobación no equivale a aprobar cambios destructivos, migraciones de datos ni despliegues productivos.
