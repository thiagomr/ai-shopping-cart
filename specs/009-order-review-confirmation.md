---
status: done
created: 2026-12-09
---

# 009 · Order review and confirmation flow

## Summary
Add a frontend-only order review and demo confirmation flow after cart editing. The review page will present the current cart lines and authoritative cart total using the supplied mockup hierarchy, without collecting payment, delivery, or personal details. Confirming will retain an in-memory snapshot for the confirmation view, clean up the active cart by removing its items and creating a fresh empty cart, reset transient shopping state, and return the user to the shop.

## Goals
- Give users a predictable path from the cart to a calm order review page and back.
- Show cart lines, quantities, AI-origin labels, item count, subtotal/total, and an explicit demo-order notice without implying fulfillment.
- Let a user confirm a demo order without adding payment, shipping, checkout, persistence, or backend order APIs.
- Show a confirmation snapshot with a generated sample reference and the confirmed items even after the active cart is reset.
- Return the app to its initial empty-cart shopping state after successful confirmation.
- Handle empty carts, cleanup failures, loading states, keyboard interaction, responsive layout, and accessible status feedback explicitly.

## Non-goals
- Backend changes, checkout/order persistence, authentication, payment, delivery, tax, discounts, inventory reservation, or fulfillment.
- New API endpoints or changes to existing cart/tool schemas.
- Persisting order references or confirmation snapshots across reloads.
- Reworking unrelated catalog, assistant, admin, or static mockup behavior.

## Assumptions
- The existing client-side navigation in `app/src/App.tsx` will gain review and confirmation routes rather than introducing a routing dependency.
- The existing cart API is the only cleanup mechanism: current items are removed through the existing item-delete endpoint, then a new anonymous cart is created and stored.
- The server-returned cart total remains authoritative for the order total; any displayed line totals use the current cart product price and quantity only for presentation.
- The confirmation reference is a client-generated demo identifier and need not be globally unique or recoverable after reload.
- Existing AI-origin metadata is transient browser state and should be carried into the review/confirmation snapshot, then cleared with the cart reset.
- The supplied order-review and confirmation sections in `docs/design/mockups/index.html`, plus `docs/design/frontend-guidelines.md`, are the visual and interaction references; existing FreshCart branding and app conventions remain in force.
- No `CONTEXT.md` exists currently; running `/prep` would improve future specs and implementation context.

## Open questions
- None.

## Phases

### Phase 1 · Order review surface
Goal: let a user reach a responsive, accessible review page that accurately reflects the active cart and can return to editing.

- [x] Add a review route and navigation actions from the cart surface in `app/src/App.tsx`, preserving browser back behavior and redirecting an empty or unavailable cart to `/shop` with an explanatory state.
- [x] Create a focused review feature component under `app/src/features/order/` that renders cart lines, product imagery and units, quantities, per-line totals, the exact `Suggested by AI Assistant` label where applicable, an edit-cart action, demo-order notice, item count, delivery-not-included row, and the server-backed order total.
- [x] Add the review layout and responsive styles to the existing frontend styling, following the mockup hierarchy and documented color, typography, surface, focus, reduced-motion, and non-color-only status guidance without adding a styling dependency.
- [x] Add focused UI tests covering navigation into review, accurate line and total rendering, AI-origin labeling, edit/back navigation, empty-cart redirect, and loading/error presentation.

**Done when:** a cart with items can be opened as an order review at desktop and mobile layouts, shows the mockup-aligned summary without payment or delivery claims, and an empty cart cannot be confirmed.

### Phase 2 · Demo confirmation and cart reset
Goal: confirm a review locally, show a non-persistent order snapshot, and restore the app to a fresh empty shopping state.

- [x] Extend the cart state boundary in `app/src/features/cart/useCart.ts` or a directly related order hook with an explicit confirmation/reset operation that snapshots the reviewed lines and AI labels, removes all existing cart items through the existing API, creates and stores a fresh empty cart, clears transient assistant/cart markers, and exposes loading and failure states.
- [x] Add the confirmation route and presentation under `app/src/features/order/`, including a client-generated sample reference, confirmed-at display, item summary, total, portfolio/demo disclaimer, cart count of zero, and a back-to-market action; keep the snapshot in memory only.
- [x] Wire the review confirmation action to the reset operation so success navigates to the confirmation view, while any cleanup or fresh-cart creation failure stays on the review flow, reports the error clearly, and never presents a false confirmation.
- [x] Add focused tests for successful multi-item cleanup and fresh-cart replacement, snapshot rendering after reset, transient state clearing, generated reference display, confirmation navigation, cleanup failure/retry behavior, and no payment/order API request.

**Done when:** confirming a non-empty review produces a confirmation snapshot, the active cart is empty with a new stored cart identifier, the shop shows the initial cart state, and failures are explicit and retryable.

### Phase 3 · Flow hardening and verification
Goal: make the complete review-to-confirmation flow reliable and consistent with the frontend accessibility and responsive standards.

- [x] Add semantic headings, landmarks, labels, live status/error announcements, visible keyboard focus, usable button/link names, meaningful product alt text, and reduced-motion behavior across review and confirmation surfaces.
- [x] Verify desktop and mobile composition against the order-review and confirmation mockups, including long product names, multiple quantities, image failures, narrow widths, empty states, and cleanup loading/disabled states.
- [x] Update directly related frontend documentation or feature inventory to describe the demo-only review/confirmation behavior and its non-persistent cleanup semantics.
- [x] Run the app's focused order-flow tests, then `npm test`, `npm run lint`, `npm run typecheck`, and the production build; fix only issues introduced by this flow.

**Done when:** the complete catalog-to-cart-to-review-to-confirmation journey is keyboard-usable and responsive, tests cover the success and failure paths, and all documented app checks pass.

## Decisions
<!-- Filled by /spec for upfront choices and by /cook during implementation. -->
- [upfront] Keep the flow frontend-only and demo-only — the request explicitly excludes payment and other checkout behavior, and no order API exists.
- [upfront] Use `/review` and `/confirmation` client-side routes — the current app already uses lightweight history navigation and does not need a routing dependency for two additional views.
- [upfront] Snapshot the reviewed cart in memory before cleanup — confirmation should show what was confirmed while avoiding persistence.
- [upfront] Remove current cart lines and create a fresh anonymous cart after confirmation — this returns the app to its initial state and avoids retaining a completed cart identifier.
- [upfront] Redirect an empty review entry to `/shop` — there is nothing meaningful to confirm, and the selected behavior keeps the user in the shopping flow.
- [upfront] Treat cleanup as a prerequisite for confirmation — the UI must not claim success if item removal or fresh-cart creation fails.
- [phase 2] Navigate to the in-memory confirmation view after successful cleanup — the confirmation snapshot must be visible before the user returns to the market, while the active cart is already reset.

## Follow-ups
<!-- Out-of-scope discoveries land here during /cook. -->
