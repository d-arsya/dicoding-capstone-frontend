# Frontend Network Polling Audit

Audit date: 2026-11-27

Scope: all handwritten files under `frontend/src`. Generated OpenAPI output, build output, dependencies, documentation, manual retry buttons, and mutation-triggered query invalidation are not treated as polling.

No polling implementation was changed as part of this audit.

## Confirmed network polling

| Surface                        | Query hook                                                 | Endpoint                                                  | Interval and lifetime                                                                                                               | Realtime relationship                                                                                                                                                                                           |
| ------------------------------ | ---------------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public customer order tracking | `usePublicOrder` in `src/hooks/use-public-ordering.ts`     | `GET /api/v1/public/orders/:orderToken`                   | Every 10 seconds while the order is active and the page's `polling` flag is enabled. It stops for `delivered` and `expired` orders. | Hybrid fallback. `OrderTrackingPage` uses Centrifugo through `usePublicOrderRealtime`; polling is disabled after the live connection is established and re-enabled while realtime is connecting or unavailable. |
| Cashier order queue            | `useCashierOrders` in `src/hooks/use-cashier-orders.ts`    | `GET /api/v1/orders` with queue and pagination parameters | Every 10 seconds for as long as the query is mounted.                                                                               | Polling remains active even while `useCashierRealtime` has an active Centrifugo subscription. Publications also invalidate the same tenant-scoped order queries.                                                |
| Current cashier shift          | `useCurrentShift` in `src/hooks/use-cashier-operations.ts` | `GET /api/v1/shifts/current`                              | Every 10 seconds for as long as the query is mounted.                                                                               | Polling remains active even while `useCashierRealtime` has an active Centrifugo subscription. Publications also invalidate the current-shift query.                                                             |

## Timers and refreshes that are not polling

- `src/features/customer-ordering/order-tracking-page.tsx` runs a one-second countdown timer. It does not send a request every second; it performs one explicit refetch when the local expiry countdown reaches zero.
- `src/features/platform-admin/tenants/tenants-page.tsx` uses `setTimeout` only to debounce search input.
- Calls to `refetch()` in error, retry, or refresh buttons are user-triggered one-shot requests.
- Query invalidations after mutations or realtime publications are event-triggered refreshes, not interval polling.
- Chatbot responses in `src/lib/api/chatbot.ts` use an SSE response stream through `fetch` and `ReadableStream`.
- `src/lib/realtime/use-realtime-invalidation.ts` uses Centrifugo's WebSocket client for public order and Cashier query invalidation.

## Count

- Three interval-polled queries were found.
- One is a WebSocket fallback that stops when realtime is live.
- Two Cashier queries continue polling alongside WebSocket invalidation.
