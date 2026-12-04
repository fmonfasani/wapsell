# Wapsell — Plan integral de migración Remix 2 a React Router 8

**Versión:** 0.2  
**Estado:** APROBADO COMO ESTRATEGIA Y PLAN DE EJECUCIÓN — 2026-12-04  
**Fecha:** 2026-12-04  
**Rama de trabajo:** migration/full-otrarondamas  
**Documento precedente:** docs/PLAN-ANDROID-ERP-MODERNIZATION-v0.1.md  
**Baseline importado:** 3ca0f5ab4f689a483c0f4107b13cf64ba4245149

---

## 1. Decisión ejecutiva

Se adopta la estrategia **GO condicionado y por etapas** para evolucionar el frontend web desde Remix 2.x hasta **React Router 8 Framework Mode**.

La ruta será:

1. Estabilizar Remix 2 y establecer un baseline reproducible.
2. Migrar a React Router 7 Framework Mode como etapa intermedia de compatibilidad.
3. Adoptar en RR7 las APIs, flags y prácticas de transición documentadas para RR8.
4. Migrar a React Router 8 Framework Mode.
5. Estabilizar, endurecer y validar la PWA ERP.
6. Continuar con offline read-only y Android ERP mediante TWA, respetando los gates del plan general.

**RR7 no es el destino final ni justifica una segunda reescritura.** Es una etapa técnica acotada para retirar dependencias Remix 2, validar la adopción del framework React Router y preparar el salto a RR8. La migración debe diseñarse para minimizar trabajo duplicado.

La aprobación de este plan no autoriza cambios en main, producción, datos productivos, publicación en Play Store ni cutover. Esas operaciones conservan autorización específica del Owner.

## 2. Fundamento y evidencia

### 2.1 Estado comprobado del repositorio

La inspección de la rama migration/full-otrarondamas confirma:

- Frontend: apps/wapsell-remix.
- Remix packages declarados en versión ^2.15.0.
- React y React DOM declarados en ^18.3.1.
- No existe vite.config.ts en la aplicación.
- Existe remix.config.ts con ignoredRouteFiles y serverModuleFormat: esm.
- Scripts actuales: remix dev, remix build y remix-serve.
- TypeScript strict está habilitado, target ES2022 y moduleResolution bundler.
- TanStack Query 5, Socket.IO 4 y Zod 4 son dependencias presentes.
- Playwright y Vitest están declarados para pruebas.
- La app tiene 118 archivos de rutas y 84 archivos de tests identificados en el inventario de v0.1. Estas cantidades son inventario por nombre, no garantía de cobertura efectiva.

El workflow Remix Quality previamente agregado pasó typecheck, ESLint, tests unitarios y build en una ejecución registrada. Esa evidencia es un baseline puntual, no sustituye la validación del HEAD actual ni demuestra cobertura E2E completa.

### 2.2 Estado de soporte y requisitos de RR8

La documentación oficial consultada al 2026-12-04 indica:

- React Router 8 fue publicado el 17-06-2026.
- Remix v2 fue declarado End of Life con RR8 y dejó de recibir actualizaciones de seguridad.
- RR8 requiere como mínimo Node 22.22.0, React 19.2.7 y React DOM 19.2.7.
- Framework Mode requiere Vite 7 o superior.
- RR8 es ESM-only y actualiza el baseline TypeScript a ES2022.
- La guía oficial recomienda actualizar primero a la última RR7, adoptar las Future Flags y APIs opt-in de RR8, eliminar deprecaciones y luego actualizar a RR8. Los cambios deben hacerse en pasos pequeños y con commits separados.

Fuentes oficiales:
- https://reactrouter.com/upgrading/v7
- https://reactrouter.com/upgrading/future
- https://reactrouter.com/changelog
- https://remix.run/blog/react-router-v8

### 2.3 Política de versiones

La versión destino es **React Router 8.x estable**, no una beta, canary ni prerelease.

Política para fijar versiones concretas durante la ejecución:

- Node: preferir la línea Active LTS soportada por RR8; al momento de ejecutar, validar la versión LTS vigente y compatibilidad de todos los paquetes. Node 22 solo se acepta si cumple el mínimo vigente publicado por RR8.
- React y React DOM: misma versión exacta, nunca desalineadas; mínimo oficial RR8 19.2.7.
- React Router y paquetes oficiales asociados: misma línea 8.x y versiones compatibles entre sí.
- Vite: versión estable soportada por RR8 y por plugins utilizados; mínimo oficial 7+.
- TypeScript: versión estable compatible con RR8, Vite y plugins.
- Lockfile versionado y reproducible; no usar rangos sin lockfile como evidencia de versión efectiva.
- No fijar números de patch por anticipado en este documento. Se seleccionarán mediante instalación limpia, peer dependency checks, build y pruebas en el momento de cada etapa.

## 3. Objetivos y no objetivos

### Objetivos

1. Retirar Remix 2 como plataforma de ejecución del frontend ERP.
2. Adoptar React Router 8 Framework Mode con Vite.
3. Mantener SSR, loaders, actions, revalidación, manejo de errores y code splitting.
4. Preservar autenticación, sesiones, autorización y aislamiento multi-tenant.
5. Preservar contratos HTTP, DTOs, eventos Socket.IO y semántica de negocio.
6. Mantener TanStack Query, Zod, Socket.IO y paquetes compartidos salvo incompatibilidad demostrada.
7. Conservar PWA, manifests y service worker con comportamiento seguro.
8. Mantener una ruta reversible hasta completar aceptación.
9. Obtener builds, tests y CI reproducibles por etapa.

### No objetivos

- Reescribir el frontend desde cero.
- Migrar NestJS, Prisma o PostgreSQL.
- Cambiar DTOs, endpoints, eventos Socket.IO o reglas de negocio como parte de esta migración.
- Cambiar proveedor de autenticación o rediseñar identidad/Membership/Business.
- Rediseñar visualmente el ERP.
- Reemplazar TanStack Query por otra solución sin ADR específico.
- Migrar la app React Native ni eliminarla.
- Incorporar funcionalidades de negocio ajenas a la modernización.
- Desplegar a producción, cambiar dominio o publicar en Play Store como consecuencia automática de completar la migración.

## 4. Arquitectura objetivo

### 4.1 Frontend

- React Router 8 Framework Mode.
- Vite como build tool y dev server.
- React y React DOM en versiones iguales y soportadas.
- TypeScript strict.
- SSR habilitado y probado, salvo decisión documentada respaldada por evidencia.
- Route modules con loaders/actions y tipos generados por React Router.
- TanStack Query para el estado servidor que ya administra.
- Zod para validación compartida donde corresponda.
- Socket.IO para tiempo real, preservando eventos y autenticación actuales.
- Paquetes compartidos existentes: design-system, shared-types y ui-kit.

### 4.2 Backend y contratos

NestJS + Prisma + PostgreSQL continúan como fuente de verdad. No se modifica su arquitectura por esta migración.

Se consideran contratos protegidos:
- Rutas y métodos HTTP.
- DTOs y schemas públicos.
- Códigos HTTP y semántica de errores.
- Cookies, sesión, refresh y logout.
- Claims, roles, permisos y Business Context.
- Eventos Socket.IO, rooms, payloads y reglas de autorización.
- Transacciones e invariantes de ventas, caja, inventario, pedidos, pagos y devoluciones.

Cualquier cambio requerido en estos contratos se detiene, documenta y solicita aprobación antes de implementarse.

## 5. Gobierno de ejecución

### 5.1 Fuente de verdad

Orden de autoridad:

1. Aprobaciones explícitas del Owner registradas en este plan o ADR posterior.
2. Especificaciones aprobadas vigentes.
3. Código, tests, workflows y configuración del HEAD de la rama de trabajo.
4. Issues y PRs con decisión explícita.
5. Documentación histórica.
6. Propuestas técnicas no aprobadas.

Una sugerencia, issue abierto o comentario no equivale a una decisión aprobada.

### 5.2 Disciplina de cambios

- Trabajar exclusivamente en migration/full-otrarondamas salvo autorización expresa.
- No modificar main ni producción.
- Un cambio lógico por commit; separar upgrades de dependencias, cambios de configuración y refactors funcionales.
- No mezclar migración de router con cambios de negocio.
- Mantener CI read-only: lint, typecheck, tests y build no deben modificar archivos versionados.
- No desactivar tests, type checks, gates ni reglas de seguridad para conseguir verde.
- No ocultar fallas preexistentes: clasificarlas con evidencia y crear baseline.
- No actualizar masivamente dependencias no relacionadas.
- Antes de cada etapa: registrar SHA base, estado del árbol y resultados de validación.
- Después de cada etapa: revisar diff, lockfile, dependencias duplicadas, imports residuales y compatibilidad.
- Todo cambio de alcance, contrato, schema, seguridad o arquitectura se registra como ADR/Owner Ruling.

### 5.3 Ajustes sobre la marcha

El plan se cumple como baseline obligatorio. Se permiten ajustes cuando la evidencia técnica lo requiera, bajo estas reglas:

1. Registrar el hallazgo y evidencia reproducible.
2. Explicar impacto en alcance, arquitectura, seguridad, calendario y rollback.
3. Clasificar el ajuste:
   - A: implementación interna sin cambio de alcance ni contrato; puede resolverse dentro de la fase.
   - B: cambio de secuencia o herramienta sin alterar objetivos, contratos ni invariantes; documentar antes de continuar.
   - C: cambio de arquitectura, alcance, contrato, schema, seguridad, datos o producción; detener la tarea afectada y solicitar aprobación explícita.
4. Actualizar plan/ADR y criterios de aceptación antes de ejecutar ajustes B o C.
5. No usar la excepción de ajustes para introducir funcionalidades o upgrades no relacionados.

## 6. Fases, actividades y gates

## Fase 0 — Baseline reproducible y protección

**Objetivo:** conocer el estado real del código y disponer de una base verificable.

Actividades:
- Confirmar HEAD, branch, working tree y relación con remoto.
- Confirmar versiones de Node/npm, lockfiles y engines por workspace.
- Ejecutar instalación limpia con lockfiles.
- Ejecutar frontend typecheck, lint, unit tests, E2E disponibles y production build.
- Ejecutar checks relevantes de API sin modificarla.
- Revisar configuración de Remix, SSR, sesiones, cookies, route conventions y server entry.
- Inventariar rutas, loaders, actions, fetchers, error boundaries, resource routes y imports Remix.
- Inventariar dependencias que usan React 18, Remix runtime o APIs privadas.
- Revisar Vite, PostCSS, Tailwind, ESLint, Vitest, Playwright y Docker.
- Verificar workflows, branch filters, permisos, required checks y que no se active deploy desde la rama de migración.
- Guardar logs y clasificar fallas preexistentes, regresiones y fallas ambientales.

**Entregables:** baseline técnico, matriz de rutas/APIs, inventario de dependencias y riesgos.

**Gate G0:** instalaciones y comandos reproducibles; fallas restantes clasificadas con evidencia; producción protegida.

## Fase 1 — Estabilización Remix 2

**Objetivo:** reducir deuda y establecer pruebas antes de modificar el framework.

Actividades:
- Corregir errores de compilación, TypeScript, lint y tests dentro del alcance.
- Hacer read-only los checks de CI.
- Corregir tests frágiles y datos compartidos que impidan ejecuciones repetibles.
- Crear pruebas de caracterización para flujos críticos y contratos.
- Verificar SSR, hidratación, errores y navegación.
- Verificar auth, sesión, logout, MFA si está implementado, y cambio de Business.
- Documentar comportamiento actual de loaders/actions y revalidación.
- No hacer upgrade mayor masivo de dependencias.

**Gate G1:** build, typecheck, lint y tests relevantes verdes; flujos críticos caracterizados; ningún contrato modificado.

## Fase 2 — Preparación de compatibilidad y spike RR7

**Objetivo:** probar el camino de migración sobre código real antes de convertir toda la aplicación.

Actividades:
- Crear inventario de imports y APIs Remix por categoría.
- Detectar uso de json/defer, fetchers, forms, sessions, cookies, uploads, resource routes, server-only modules, entry.server, entry.client y adapters.
- Identificar APIs removidas o modificadas en RR7.
- Revisar runtime Node, ESM, package exports y dependencias CommonJS.
- Probar Vite plugin y configuración mínima en un spike aislado dentro de la rama.
- Seleccionar un conjunto representativo de rutas: pública, autenticada, loader/action, formulario, error boundary y ruta protegida multi-tenant.
- Medir cambios, riesgos y comportamiento SSR.
- Definir estrategia de sesiones y runtime de servidor sin cambiar semántica de auth.

**Gate G2:** spike compila y ejecuta rutas representativas; SSR y sesión funcionan; impacto estimado y estrategia de rollback documentados. Si no pasa, detener la conversión general y presentar alternativas.

## Fase 3 — Migración Remix 2 a React Router 7 Framework Mode

**Objetivo:** completar la adopción del framework RR7 sin reescribir la aplicación.

Actividades:
- Migrar paquetes @remix-run a paquetes oficiales RR7 correspondientes.
- Incorporar Vite y plugin oficial de React Router.
- Migrar remix.config.ts a configuración react-router.config.ts y vite.config.ts según documentación de la versión elegida.
- Migrar scripts dev/build/serve y runtime de producción.
- Adaptar imports a react-router y paquetes runtime correspondientes.
- Migrar route conventions, types y generación de tipos.
- Adaptar loaders, actions, redirects, responses, forms, fetchers, error boundaries y resource routes.
- Mantener SSR y verificar streaming/deferred behavior si se utiliza.
- Resolver warnings y APIs obsoletas.
- Mantener React 18 inicialmente si RR7 y dependencias lo permiten; separar el upgrade a React 19 para reducir variables.
- Actualizar lockfile y eliminar paquetes Remix residuales solo cuando ya no haya referencias.
- No cambiar componentes funcionales ni contratos salvo corrección estrictamente necesaria y aprobada.

**Gate G3:** RR7 Framework Mode compila; SSR, auth, sesiones, loaders/actions, rutas protegidas, multi-tenant y Socket.IO pasan pruebas; sin imports runtime Remix residuales no justificados.

## Fase 4 — Preparación RR8 sobre RR7

**Objetivo:** llegar a RR8 con cambios deprecados resueltos y APIs de transición adoptadas.

Actividades:
- Actualizar a la última versión estable RR7 compatible antes de activar flags.
- Adoptar todas las Future Flags v8 activas aplicables a Framework Mode.
- Revisar middleware y context propagation; asegurar que auth, logging y Business Context no cambien semántica.
- Adoptar el comportamiento de Vite Environment API requerido.
- Revisar trailing slash, passthrough de Request, split route modules y generación de manifests.
- Eliminar APIs deprecadas y re-exports antiguos.
- Resolver warnings de consola/build.
- Ejecutar pruebas después de cada flag/cambio independiente.
- Registrar commit por paso y mantener el último estado verde como rollback.

**Gate G4:** última RR7 estable con todas las flags v8 aplicables activadas, sin deprecaciones relevantes y con suite completa verde.

## Fase 5 — Upgrade de plataforma y React Router 8

**Objetivo:** adoptar RR8 con sus requisitos mínimos y validar compatibilidad completa.

Actividades:
- Seleccionar Node LTS soportado por RR8 y todas las dependencias.
- Actualizar React y React DOM juntos a versión estable soportada, mínimo 19.2.7.
- Actualizar tipos React y librerías de UI/hooks que requieran React 19.
- Actualizar Vite a versión estable soportada por RR8, mínimo 7.
- Actualizar paquetes RR a 8.x alineados.
- Retirar react-router-dom si aún existe; usar exports oficiales de react-router y react-router/dom según API.
- Retirar flags v8 ya incorporadas como defaults y adaptar configuración.
- Verificar ESM-only, package exports, server build y contenedor de producción.
- Revisar cambios de React 19: Strict Mode, refs, hydration, effects, suspense y compatibilidad de librerías.
- Validar Vite plugins, Tailwind/PostCSS, Vitest, Playwright y dependencias internas.
- Revisar tsconfig target/lib ES2022 y tipos generados.
- Actualizar Dockerfile, CI y runtime de frontend sin alterar pipelines de producción.
- No introducir Server Components ni Server Actions experimentales como parte de esta migración.

**Gate G5:** RR8 Framework Mode instalado de forma reproducible; build de producción y SSR correctos; suite completa verde; dependencias sin peer conflicts relevantes; imagen/runtime de prueba funcional.

## Fase 6 — Regresión funcional, seguridad y rendimiento

**Objetivo:** demostrar equivalencia funcional y ausencia de regresiones críticas.

Matriz mínima de pruebas:
- Autenticación: login, logout, expiración, refresh, MFA cuando aplique, cookies y sesiones.
- Autorización: roles, permisos, rutas protegidas y acceso directo a recursos.
- Multi-tenant: usuario con múltiples Businesses, cambio de Business, aislamiento de datos y eventos.
- Ventas: creación, detalle, estados y consistencia.
- Caja: apertura, movimientos, cierre y restricciones.
- Inventario: consulta, movimientos y consistencia.
- Pedidos: creación, actualización, estados y relaciones.
- Pagos: creación, estados, callbacks/webhooks si participan en UI, idempotencia visible.
- Devoluciones: permisos, estados y relación con venta/pedido.
- Tiempo real: conexión, reconexión, rooms, autorización, eventos y limpieza.
- Navegación: rutas profundas, back/forward, refresh, errores 404/500.
- SSR/hidratación: errores de mismatch, datos sensibles y render en servidor.
- Accesibilidad y responsive en resoluciones relevantes.
- Performance: bundle, route splitting, carga inicial y navegación.
- Seguridad: cache headers, cookies, CSRF si aplica, XSS, exposición de datos, dependencias y aislamiento tenant.

**Gate G6:** todos los flujos críticos aprobados; ninguna regresión severa; resultados y cobertura de pruebas adjuntos al PR.

## Fase 7 — PWA ERP sobre RR8

**Objetivo:** asegurar que la PWA funcione con los nuevos bundles y lifecycle.

Actividades:
- Separar manifest ERP de manifest cliente.
- Auditar scope, start_url, display, icons y estrategia de instalación.
- Revisar service worker: install, activate, fetch, skipWaiting/clientsClaim si aplican, versionado y limpieza de caches.
- Evitar cachear indiscriminadamente respuestas autenticadas, datos sensibles, mutaciones o endpoints API.
- Evitar servir HTML/assets de versiones incompatibles.
- Validar actualización con pestañas abiertas y sesiones activas.
- Validar offline/online, navegación profunda, logout y cambio de Business.
- Mantener comportamiento offline limitado a lo autorizado en el plan general.

**Gate G7:** instalación PWA y actualización verificadas; no hay exposición cross-user/tenant ni regresión de auth.

## Fase 8 — Offline read-only

**Objetivo:** implementar consulta offline segura, limitada y explícita.

Actividades:
- Definir allowlist de entidades y campos offline.
- Justificar por caso de uso qué datos pueden persistirse.
- Usar IndexedDB con versionado, TTL, límites de tamaño y timestamps.
- Aislar por identidad y Business.
- Purga obligatoria en logout, cambio de usuario, cambio de Business y expiración.
- No guardar tokens, secretos ni credenciales.
- No persistir pagos sensibles ni información que no sea necesaria.
- Mostrar antigüedad, estado offline y limitaciones de cada vista.
- Bloquear escrituras, reintentos mutantes y colas offline.
- Probar pérdida/recuperación de red y cambios de identidad/tenant.

**Gate G8:** ninguna mutación offline ejecutada o encolada; expiración y aislamiento verificados; revisión de seguridad aprobada.

## Fase 9 — Android ERP mediante TWA

**Objetivo:** empaquetar la PWA ERP estable como experiencia Android instalable.

Actividades:
- Spike Bubblewrap/TWA con dominio/origen HTTPS definitivo aprobado.
- Verificar manifest, service worker, navegación y relación de confianza.
- Configurar Digital Asset Links, package ID y firma.
- Validar teclado, navegación, uploads, cámara/archivos si aplican, notificaciones y sesiones.
- Probar en dispositivos Android reales y versiones soportadas.
- Generar AAB de prueba y checklist de publicación.
- Mantener React Native fuera de esta migración.

**Gate G9:** TWA instalable y flujos críticos utilizables; AAB firmado y validado. Publicación requiere autorización independiente.

## Fase 10 — Release Candidate y cutover controlado

**Objetivo:** cerrar la modernización con evidencia y preparar una eventual salida.

Actividades:
- Ejecutar B3/B4 y todos los required checks aplicables.
- Ejecutar frontend quality, API regression, E2E, seguridad y performance.
- Revisar dependencias, licencias, SBOM si está disponible y vulnerabilidades.
- Revisar diff completo, lockfiles, configuración, Docker, CI y permisos.
- Documentar runbook, monitoreo, rollback y criterios de abort.
- Preparar release candidate sin desplegar automáticamente a producción.
- Probar backup/restore cuando el cambio de despliegue lo requiera.

**Gate G10:** evidencia completa, revisión independiente cuando esté disponible, rollback ensayado y aceptación funcional.

**Cutover:** siempre separado y sujeto a autorización expresa del Owner. Requiere ventana, responsables, backup/restore, monitoreo, health checks, validación de flujos críticos y rollback inmediato disponible.

## 7. Estrategia de pruebas y evidencia

### Pirámide mínima

- Unitarias: utilidades, validaciones, componentes y lógica aislada.
- Integración: loaders/actions, auth/session, API clients, Socket.IO y persistencia cliente.
- E2E: login, selección Business, ventas, caja, inventario, pedidos, pagos y devoluciones.
- Contratos: DTOs, códigos, payloads y eventos existentes.
- Seguridad: aislamiento multi-tenant, sesión, cookies, cache y datos offline.
- Smoke de producción-like: build, arranque, SSR y rutas críticas en contenedor.

### Reglas de evidencia

Cada gate debe adjuntar:
- SHA exacto probado.
- Workflow/run y jobs relevantes.
- Comandos ejecutados y códigos de salida.
- Tests ejecutados, omitidos y motivo.
- Fallas conocidas y clasificación.
- Capturas/logs cuando agreguen evidencia.
- Diff y dependencias revisados.

Un workflow verde no demuestra por sí solo aceptación funcional. Un build verde no demuestra runtime. Un PR mergeado no equivale a cutover ni a cierre global.

## 8. Rollback y recuperación

- Conservar un commit/tag interno del último estado verde por etapa.
- No borrar la configuración anterior hasta que la etapa nueva supere su gate.
- Mantener la rama de trabajo separada de main.
- Si falla una migración, revertir el commit lógico más reciente o volver al último SHA verde.
- No resolver un rollback mediante cambios improvisados de contrato/backend.
- No ejecutar rollback productivo porque no hay cutover autorizado; cualquier eventual reversión de producción requiere runbook y aprobación.
- Lockfiles deben permitir reinstalar exactamente cada estado verde.
- Registrar causa raíz y evidencia antes de reintentar.

## 9. Riesgos principales y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Incompatibilidades de APIs Remix 2 | Inventario y spike antes de conversión completa |
| Doble trabajo entre RR7 y RR8 | RR7 como puente acotado; adoptar flags v8 desde el inicio |
| React 19 rompe librerías o comportamiento | Separar upgrade React de RR7 y validar matriz de dependencias |
| ESM-only afecta runtime/paquetes CommonJS | Auditar imports, exports, adapters y Docker en spike |
| Vite cambia build/output y manifests | Validar server/client build, rutas y service worker |
| Sesiones/auth se alteran | Tests de caracterización y no cambiar contratos |
| Aislamiento multi-tenant se degrada | Pruebas negativas entre Businesses y revisión de eventos |
| Socket.IO pierde auth/rooms | Pruebas de conexión, reconexión y autorización |
| PWA sirve bundles mezclados | Estrategia de versionado y actualización atómica |
| Offline expone datos | Allowlist, TTL, partición por tenant y purga |
| CI ejecuta deploy por error | Verificar filtros y permisos; deploy solo main con gate separado |

## 10. Criterios globales de aceptación

La migración se considera técnicamente completada cuando:

1. RR8 Framework Mode es el runtime frontend de la rama objetivo.
2. Node, React, Vite y paquetes RR están en versiones estables soportadas y fijadas en lockfile.
3. Instalación limpia, build, typecheck, lint, unit, integration y E2E relevantes pasan.
4. SSR, loaders/actions, sesiones, auth y MFA aplicable funcionan.
5. Aislamiento de Business y autorización server-side permanecen intactos.
6. API y Socket.IO conservan contratos y semántica.
7. Flujos críticos de negocio pasan regresión.
8. PWA actualiza sin mezclar bundles ni exponer datos.
9. Offline, si está habilitado, es exclusivamente read-only y aislado.
10. Android TWA, si está incluido en el release, supera pruebas en dispositivos reales.
11. CI no habilita deploy productivo desde la rama de migración.
12. Diff, rollback y evidencia de gates están documentados.
13. No hay cambios en main/producción sin autorización expresa.

El cierre de RR8 no implica automáticamente el cierre de PWA, offline, Android ni cutover: cada uno conserva su gate.

## 11. Orden de prioridad

1. Seguridad, integridad de datos, auth y aislamiento multi-tenant.
2. Baseline reproducible y CI.
3. Estabilización Remix y pruebas de caracterización.
4. Spike y migración RR7.
5. Preparación RR8 y upgrade RR8.
6. Regresión funcional y hardening.
7. PWA.
8. Offline read-only.
9. TWA Android.
10. Release candidate y eventual cutover autorizado.

## 12. Decisión del Owner

El Owner decide adoptar la ruta Remix 2 → React Router 7 Framework Mode → React Router 8 Framework Mode, con RR7 como puente de compatibilidad y RR8 como destino.

El plan general v0.1 continúa vigente para los objetivos ERP Web/Android, offline, protección de backend y cutover. Este documento v0.2 amplía y reemplaza la estrategia de evolución del frontend, y agrega fases y gates específicos de migración de framework.

La aprobación de este plan habilita la planificación y ejecución técnica en la rama migration/full-otrarondamas conforme a sus gates. No habilita cambios en main, producción, datos productivos, contratos, schema ni publicación.

---

**Estado:** plan integral aprobado para ejecución controlada en la rama migration/full-otrarondamas.  
**Primera acción:** completar/verificar Fase 0 sobre el HEAD actual y continuar secuencialmente.  
