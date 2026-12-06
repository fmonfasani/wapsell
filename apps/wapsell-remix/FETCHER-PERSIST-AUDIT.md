# Stage B — v3_fetcherPersist audit

- Base: `main` at `b58ef0d698b268635dbafaeb9abf2e2d6885c45b`
- Candidate branch: `migration/react19-rr8-stage-b-fetcher-persist-20261206`
- Scope: `apps/wapsell-remix` UI source (route modules, components, hooks, root and middleware).
- Status: source audit completed; candidate flag enabled; runtime regression validation pending.

## Official behavior

The Remix v2 `v3_fetcherPersist` flag changes fetcher cleanup from component-unmount-based cleanup to cleanup after the fetcher returns to `idle`. A fetcher unmounted while pending remains in-flight instead of being immediately aborted. It remains visible to `useFetchers()` while pending. If its owner is not mounted when the request completes, its result is not post-processed: redirects are not followed and errors do not bubble into the unmounted UI. If a component mounts the same keyed fetcher elsewhere, its result can be processed there.

References:
- https://v2.remix.run/docs/start/future-flags/#v3_fetcherpersist
- https://v2.remix.run/docs/start/changelog/#persistence-future-flag

## Source inventory

The UI source scan covered all 118 route modules, 40 component modules, 7 custom hooks, `root.tsx` and `middleware.ts`.

Fetcher usage was found in:

| File | Usage / purpose |
|---|---|
| `app/routes/_business.panel.mensajes.tsx` | Multiple independent fetchers for send/edit/delete/react/star/forward, older-message loading, upload, product search/share, cart, order and conversation management |
| `app/routes/_business.panel.ventas.tsx` | Product search, quote and sale submission |
| `app/routes/_customer.tienda_.$slug.tsx` | Order submission, store synchronization and incremental listing |
| `app/routes/_customer.tienda_.$slug_.chat.tsx` | Older-message loading, send, cart, upload, ask and chat actions |
| `app/routes/_customer.tienda_.$slug_.producto.$id.tsx` | Add-to-cart/action submission |
| `app/components/chat/StoreChatExtras.tsx` | Store chat suggestions |
| `app/components/explorer/ExplorerSearch.tsx` | Debounced explorer suggestions via `fetcher.load` |
| `app/components/explorer/FavoriteButton.tsx` | Favorite mutation and optimistic pending state |
| `app/components/panel/DeliveryEditor.tsx` | Delivery configuration save |
| `app/components/panel/LocationEditor.tsx` | Location lookup and save |
| `app/components/store/CheckoutDelivery.tsx` | Address loading, delivery quote and address save |
| `app/components/store/StoreSearch.tsx` | Debounced store suggestions via `fetcher.load` |
| `app/hooks/useUnreadAlerts.ts` | Unread summary polling/load |

No `useFetchers()` usage or explicit fetcher keys were found in the scanned UI source. The application therefore does not currently aggregate fetcher state through `useFetchers()`; the principal behavior change is that pending requests can outlive their owner component.

## Compatibility assessment

- Read-only suggestion/search/load fetchers may finish after the search or owning route unmounts. Their data has no mounted consumer in that case, so it is not rendered.
- Mutating fetchers in messaging, sales, checkout, favorites, cart and delivery/location flows may finish after navigation/unmount. This is consistent with the new flag's intended in-flight lifecycle, but must be covered by regression checks for duplicate submissions, user-visible pending states and error handling while the owner remains mounted.
- The source scan found no dependency on global `useFetchers()` state and no keyed cross-component fetcher remount pattern.
- Do not infer that an unmounted fetcher's action result, redirect or error will be handled by the old component. Under the new behavior, it will not be post-processed unless the same keyed fetcher is mounted elsewhere.

## Required validation before merge

1. Typecheck, lint, unit tests and production build on the exact PR head SHA.
2. Messaging: send, upload, edit/delete, forward, product search/share and cart action while mounted; navigate away during a pending mutation and verify no duplicate side effect on return.
3. Customer chat: send, upload, cart and older-message load; test navigation while pending.
4. Checkout: address load/save and delivery quote; verify pending and error feedback while mounted.
5. Sales and storefront: quote/sale submission, add-to-cart and suggestion loading.
6. Favorites and unread alerts: mutation pending state and polling/load after route changes.
7. Run critical Playwright E2E in the configured integration environment. If E2E cannot run, record it as not run; do not treat unit/CI success as a substitute.

No backend, API, database, auth, realtime, Kafka, PWA or production deployment changes are part of this stage.
