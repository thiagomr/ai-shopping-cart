---
status: done
created: 2026-12-09
---

# 007 · AI-added cart item label

## Summary
Identify products that were added to the cart through the AI assistant by showing a small star icon and the text “Added by AI assistant” on the cart item. The provenance is intentionally frontend-session-only: it is not added to the database or cart API contract, and the label may disappear after a page reload. This makes the origin visible without changing persisted cart data or catalog behavior.

## Goals
- Mark assistant-originated adds in the current browser session.
- Show the exact “Added by AI assistant” label with the existing small-star treatment on marked cart items.
- Keep catalog-originated adds unmarked and preserve the AI mark when a catalog action merges quantity into an already marked item.
- Remove the mark when the product is removed from the cart so a later catalog re-add starts unmarked.
- Preserve existing cart mutations, assistant selection behavior, accessibility, and user-visible error handling.

## Non-goals
- Persisting AI provenance in `cart_items`, adding a database migration, or changing backend entities.
- Adding `addedByAi` or another provenance field to the API response.
- Changing assistant recommendation cards, catalog cards, product details, or other surfaces outside cart items.
- Distinguishing which assistant request added an item or supporting provenance across reloads, tabs, devices, or clients.
- Adding a new icon asset or dependency; use the existing small star/icon treatment already used by the assistant UI.

## Assumptions
- The current cart endpoint remains the single mutation path; the frontend tracks provenance separately from the returned `Cart` object.
- Session-only means the in-memory state is cleared on a full page reload, and the UI does not claim that the marker is durable.
- A product ID is sufficient provenance for the current session because the cart already enforces one item per product.
- When an AI add merges into an existing cart item, the item remains marked; a catalog add never creates a new mark.
- The label and icon are rendered as accessible text/content, not only as an unlabeled visual decoration.

## Open questions
- None.

## Phases

### Phase 1 · Track assistant-originated cart additions
Goal: record and update AI-added product IDs in frontend session state without changing the backend contract.

- [x] Extend the cart/assistant frontend state boundary in `app/src/features/cart/useCart.ts`, `app/src/features/assistant/useAssistant.ts`, and `app/src/App.tsx` so successful assistant adds register the product ID while catalog adds do not.
- [x] Preserve the provenance rules for repeated adds, merged quantities, failed adds, and removal: successful AI adds mark the product, catalog adds preserve an existing mark, failed adds do not mark, and removing the item clears its mark.
- [x] Add focused hook or app-flow tests covering successful single and selected assistant adds, catalog adds, failed mutations, merge behavior, removal, and state reset on a fresh session.

**Done when:** assistant-added products can be identified by product ID during the current session, catalog additions remain unmarked, and existing cart mutations still succeed with their current error behavior.

### Phase 2 · Render the AI-added cart label
Goal: show the star and label on marked cart items while keeping unmarked items unchanged.

- [x] Update `app/src/features/cart/CartPanel.tsx` to accept session provenance and render a small star plus the exact “Added by AI assistant” label only for matching cart items, with an accessible representation for the icon/label.
- [x] Add focused UI coverage in `app/src/App.test.tsx` or a cart-focused test for the marked and unmarked cart-item states, including the label disappearing after removal and not appearing for catalog-originated additions.
- [x] Add the minimal related styling in `app/src/App.css`, following the existing cart typography, spacing, colors, responsive behavior, and small-star treatment used by the assistant panel.

**Done when:** the cart page visibly and accessibly identifies session-marked assistant products, ordinary products do not show the label, and the frontend test suite passes.

### Phase 3 · Validate the end-to-end session behavior
Goal: verify the feature integrates without API, persistence, or existing-flow regressions.

- [x] Update frontend API/type tests only where the new state boundary requires it, keeping `Cart` and cart-item response shapes unchanged.
- [x] Run the focused frontend tests covering `app/src/App.test.tsx` and any new cart/assistant hook tests, then run the frontend lint/typecheck command available in `app/package.json`.
- [x] Confirm the backend cart and assistant tests remain unchanged and passing because no backend schema, endpoint, or assistant response contract is modified.

**Done when:** the assistant-to-cart flow shows the label in the same session, reload behavior is session-only as specified, and the relevant frontend and backend checks pass without a database migration or API contract change.

## Decisions
<!-- Filled by /spec for upfront choices and by /cook during implementation. -->
- [upfront] Keep AI provenance in frontend memory only — the requested feature is visual feedback for the current session and should not alter persisted cart data.
- [upfront] Use a boolean-like set of marked product IDs rather than an API field — the backend does not need to expose or enforce this presentation-only state.
- [upfront] Preserve an existing AI mark when catalog quantity changes merge into the same product — provenance belongs to the current cart item while it remains present.
- [upfront] Clear provenance on removal — a later catalog re-add must not inherit a stale assistant marker.
- [upfront] Restrict the label to cart items and reuse the existing small-star treatment — this avoids expanding the feature to recommendation or catalog surfaces.
- [phase 1] Keep provenance mutations behind `useCart` callbacks — assistant actions can mark only successful adds while catalog actions can share removal cleanup without changing the cart API shape.

## Follow-ups
<!-- Out-of-scope discoveries land here during /cook. -->
