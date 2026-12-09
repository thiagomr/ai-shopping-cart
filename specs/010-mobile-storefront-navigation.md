---
status: done
created: 2026-12-09
---

# 010 · Mobile storefront navigation

## Summary
Improve the FreshCart storefront shell and mobile shopping experience without changing catalog, cart, or assistant API behavior. Remove the duplicate header search, make the mobile header clearly expose the cart, display products in a denser responsive grid, and provide access to the AI assistant through a bottom-center mobile control. On mobile, the assistant opens as an overlay so shoppers can ask for help without losing their current catalog or cart context.

## Goals
- Remove the top-level header search so product search has one canonical location in the catalog.
- Keep cart access visible on mobile as an icon with an accessible name and item count.
- Make the mobile header/navigation layout intentional and prevent desktop navigation controls from appearing in awkward positions.
- Display two product cards at phone widths and allow three cards when the viewport is wide enough for them to remain usable.
- Keep the AI assistant discoverable on mobile through a fixed bottom-center icon/control.
- Open the assistant in an accessible overlay/drawer on mobile while preserving the existing assistant behavior, responses, recommendation selection, and cart mutations.
- Preserve the existing desktop route-based assistant page and shopping flows unless a shared component change is required.

## Non-goals
- No backend, API schema, cart business-rule, catalog filtering, or assistant request changes.
- No new routing, icon, styling, or component-library dependency.
- No redesign of the product detail modal, checkout/review flow, admin page, or desktop visual language beyond removing the duplicate header search.
- No requirement to support a persistent assistant overlay on desktop.

## Assumptions
- `app/src/App.tsx` remains the composition point for route state and can own the mobile assistant visibility state, or delegate it to a focused UI component if that better matches existing boundaries.
- Existing text glyphs/CSS shapes or accessible inline presentation can provide cart and assistant icon affordances; adding an icon dependency is out of scope.
- The mobile assistant overlay can reuse the existing `AssistantPanel` and assistant hook state, so opening and closing it does not clear the conversation or recommendation selections.
- The catalog's existing product search remains visible and is the only search control needed after the header search is removed.
- Responsive behavior will be validated at representative phone and wider-mobile viewport widths rather than tied to a single device model.

## Open questions
- None.

## Phases

### Phase 1 · Simplified storefront shell
Goal: remove duplicate search and establish a clear, accessible responsive header with persistent cart access.

- [x] Remove the header search input and its route-changing/filter-update behavior from `app/src/App.tsx`, preserving the catalog search in `app/src/features/catalog/CatalogSection.tsx` as the canonical product search.
- [x] Update `app/src/App.tsx` and `app/src/App.css` so desktop navigation and cart access remain aligned after the search removal, while mobile shows the brand and an icon-style cart link with its count and accessible name.
- [x] Add or update focused `app/src/App.test.tsx` coverage proving the header search is absent, catalog search remains available, cart navigation remains labeled and functional, and the header controls are present in the expected responsive markup.

**Done when:** the app has one product search in the catalog, the header has no duplicate search, and a keyboard/screen-reader user can reach the cart from the header at all supported widths.

### Phase 2 · Responsive catalog grid
Goal: make the mobile catalog readable and denser without reducing product-card functionality.

- [x] Adjust the responsive rules in `app/src/App.css` so phone-width `.products` layouts render two usable columns and wider mobile widths can render three, while preserving the existing desktop auto-fill behavior.
- [x] Tune mobile card, image, filter, category, hero, and page spacing rules as needed so controls do not overflow or overlap and product names, prices, availability, and quantity controls remain usable at the target widths.
- [x] Extend the catalog UI tests or add a focused stylesheet/DOM-level regression check in `app/src/App.test.tsx` that verifies multiple product cards render in the catalog and that mobile-specific layout classes/structure remain intact without changing add, quantity, or detail interactions.

**Done when:** representative phone and wider-mobile viewports show at least two product cards per row (and three where space permits), with no clipped primary controls and existing catalog interactions still working.

### Phase 3 · Mobile assistant overlay
Goal: provide a persistent bottom-center AI assistant entry point that opens the existing assistant in an accessible mobile overlay.

- [x] Add a mobile-only assistant trigger in `app/src/App.tsx` with an accessible label, fixed bottom-center positioning, and a visible icon treatment that does not obscure catalog controls or the cart.
- [x] Implement the mobile assistant overlay/drawer using the existing `AssistantPanel` and `useAssistant` state, including close behavior, modal semantics, a clear heading, and keyboard focus handling consistent with the existing product dialog patterns.
- [x] Keep the existing `/assistant` route available for desktop and direct navigation, and ensure the mobile trigger opens/closes the overlay without changing the current pathname or discarding conversation/recommendation state.
- [x] Add focused tests in `app/src/App.test.tsx` for opening and closing the mobile assistant, accessible dialog/trigger labels, assistant message submission from the overlay, and preservation of existing recommendation/cart behavior.
- [x] Run the complete `app/` test, lint, typecheck, and production build commands and record only directly related follow-ups in this spec.

**Done when:** on mobile, the cart is visible in the header, the bottom-center assistant icon opens a usable overlay over the current page, the overlay can be dismissed accessibly, and the existing assistant-to-cart flow still passes.

## Decisions
<!-- Filled by /spec for upfront choices and by /cook during implementation. -->
- [upfront] Keep the catalog search as the single product-search control — the user identified the header search as redundant.
- [upfront] Use a brand-plus-cart mobile header and hide text navigation on mobile — this removes the misplaced top menus while preserving essential cart access.
- [upfront] Use two columns on phones and three on wider mobile when cards fit — this directly addresses the one-product-per-line problem without forcing unusably narrow cards.
- [upfront] Open the assistant as an overlay/drawer from a fixed bottom-center mobile icon — this keeps the shopper on the current page and makes the assistant discoverable without a full navigation change.
- [upfront] Reuse the existing assistant panel, hook, API contracts, and route — the change is presentation-only and should not alter assistant or cart business behavior.
- [phase 1] Kept the cart link separate from the desktop navigation so it can become an icon-only mobile affordance without changing route behavior.
- [phase 2] Used fixed two-column and wider-mobile three-column grid breakpoints, while leaving the desktop auto-fill rule unchanged.
- [phase 3] Used the existing product-dialog backdrop and focus-return pattern for the assistant drawer, with Escape dismissal and the assistant hook kept at the App composition level.

## Follow-ups
<!-- Out-of-scope discoveries land here during /cook. -->
