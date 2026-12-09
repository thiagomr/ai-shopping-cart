---
status: done
created: 2026-12-09
---

# 003 · Frontend design and modularization

## Summary
Refine the existing FreshCart React storefront by directly implementing the visual rules in `docs/design/frontend-guidelines.md` and using the screens in `docs/design/mockups/` as the reference for layout, hierarchy, and interaction presentation, while preserving the working catalog, cart, and assistant behavior. Reorganize the frontend into feature modules, focused components, and typed hooks so domain state and API orchestration are separated from presentation. Improve the assistant interaction with response-scoped selection controls and make the responsive, accessible experience verifiable at desktop and mobile widths.

## Goals
- Apply the documented grocery visual system to the existing FreshCart experience: calm paper canvas, ink text, leaf-green actions, restrained accents, clear typography, flat readable surfaces, and purposeful responsive layout.
- Treat [`docs/design/frontend-guidelines.md`](../docs/design/frontend-guidelines.md) as the normative frontend design specification and [`docs/design/mockups/`](../docs/design/mockups/) as the visual reference; implement their applicable layout, typography, color, product/cart, assistant, responsive, and accessibility guidance rather than inventing an unrelated visual direction.
- Split the monolithic `App` implementation into understandable feature modules for catalog, cart, assistant, shared UI/state, and API access without changing backend contracts.
- Encapsulate catalog, cart, and assistant side effects in typed hooks with explicit loading, empty, retry, mutation, and error states.
- Let users select assistant recommendations per response, select or unselect all current recommendations, and add only the selected items while reporting partial failures accurately.
- Preserve accessible keyboard interaction, semantic status announcements, meaningful labels, focus behavior, reduced-motion support, and sufficient contrast.
- Keep the existing app commands passing and verify the redesigned experience at supported desktop and mobile widths.

## Non-goals
- Backend changes, new endpoints, changed API schemas, checkout processing, payments, authentication, inventory reservation, or order persistence.
- Adding a routing, state-management, component-library, icon, or font dependency.
- Replacing server-side validation or treating assistant-provided prices, stock, totals, or selection validity as authoritative.
- Renaming package/API identifiers or changing the existing FreshCart brand to Jupiter Market.
- Building a full design-system package or redesigning the static mockup gallery itself.

## Assumptions
- The current `app/` package and API behavior from `specs/002-grocery-frontend.md` remain the baseline and are already functional.
- Existing React, Vite, TypeScript, Vitest, Testing Library, and oxlint dependencies are sufficient for the refactor; no new dependency is required.
- Feature boundaries can be represented with directories and public module exports under `app/src/`, while `api.ts` remains the typed transport boundary unless a narrower API module split is needed.
- The current single-page composition remains the primary user flow; catalog, cart, assistant, and product detail surfaces become independently composable rather than separate URL routes.
- Recommendation selection is scoped to each assistant response and is cleared or recalculated when that response changes; successful additions are reconciled from the server cart.
- The existing mockup HTML/CSS and frontend guidelines are the visual reference, but functional behavior follows the real API and existing product/cart response shapes.

## Open questions
- None.

## Phases

### Phase 1 · Modular storefront foundation
Goal: establish feature-oriented React modules and hooks while preserving the current catalog/cart/assistant flow and its API behavior.

- [x] Define the `app/src/` feature boundaries and public interfaces for catalog, cart, assistant, shared UI, and API/domain types; move code from `App.tsx` into focused components without introducing a new dependency.
- [x] Implement typed catalog and cart hooks for query/filter loading, anonymous-cart initialization/recovery, and add/update/remove mutations, exposing explicit state and error transitions to presentation components.
- [x] Implement a typed assistant hook for message submission, response history, request validation, loading, retry/error state, and cart-refresh coordination without changing the existing assistant request schema.
- [x] Update existing focused tests and add component/hook coverage for the extracted boundaries, including cart initialization recovery, mutation failures, assistant request validation, and server-backed cart reconciliation.

**Done when:** the current catalog-to-cart-to-assistant flow behaves as before, the main app composes feature modules rather than owning all domain state, and `npm test`, `npm run lint`, and `npm run typecheck` pass in `app/`.

### Phase 2 · Design-aligned shopping surfaces
Goal: deliver the mockup-informed FreshCart visual hierarchy and responsive catalog/cart presentation without changing business behavior.

- [x] Replace ad hoc page styles with documented design tokens and semantic component styles for canvas, typography, actions, borders, surfaces, focus states, alerts, and reduced-motion behavior, retaining FreshCart copy and identity.
- [x] Rebuild the header, search/category/filter controls, product cards/detail surface, and cart lines from the extracted modules to match the structure and hierarchy shown in `docs/design/mockups/index.html` and `docs/design/mockups/mockups.css`, including product imagery treatment, package/unit details, availability, line totals, and clear cart access.
- [x] Improve responsive composition for desktop and mobile: keep catalog controls discoverable, collapse or reposition secondary surfaces appropriately, and ensure the cart and assistant remain usable without obscuring primary shopping content.
- [x] Add the accessibility behavior required by `docs/design/frontend-guidelines.md` for dialogs/drawers, keyboard focus, icon/button names, semantic headings/landmarks, status announcements, empty/loading/retry/error states, and non-color-only status communication.
- [x] Extend UI tests for the redesigned catalog/cart states and verify the frontend-guidelines and mockup-derived visual/interaction checklist at desktop and mobile viewport widths using the repository's available browser-oriented tooling.

**Done when:** a keyboard user can browse, inspect, add, edit, and remove products in a responsive FreshCart interface that visibly follows the design guidance, with automated checks and desktop/mobile validation covering the primary states.

### Phase 3 · Selectable assistant recommendations
Goal: make assistant recommendations a clear, response-scoped batch-selection workflow integrated with the modular cart state.

- [x] Add response-scoped recommendation selection state and accessible checkbox controls, including Select all, Unselect all, selected counts, and disabled/unavailable states based on catalog-validated recommendation data.
- [x] Implement the Add selected to cart action through the normal cart item API, applying selected recommendations predictably, refreshing the server cart, and retaining explicit partial-failure details without claiming failed additions succeeded.
- [x] Redesign the assistant panel to match the mockup hierarchy with prompt examples, concise conversational responses, catalog-sourced recommendation facts, rationale, budget/status feedback, and the exact `Suggested by AI Assistant` cart label where supported by current client data.
- [x] Add focused tests for selection changes, response isolation, empty/no-match/provider-unavailable states, duplicate cart additions, add-selected partial failures, loading/disabled actions, and cart refresh after successful additions.
- [x] Run the complete `app/` test, lint, typecheck, and production build commands, then record only directly related follow-ups for any unsupported backend-driven behavior.

**Done when:** a user can ask for groceries, select or unselect recommendations from one response, add the selected items through server-backed cart mutations, see accurate success/failure feedback and updated cart state, and complete the flow on desktop and mobile.

## Decisions
<!-- Filled by /spec for upfront choices and by /cook during implementation. -->
- [upfront] Keep the FreshCart brand and existing single-page product scope — the request asks for design and organization improvements, not a product rename or navigation rewrite.
- [upfront] Follow `docs/design/frontend-guidelines.md` as the normative design direction and use `docs/design/mockups/` as the implementation reference — the requested redesign must converge on the supplied design rather than a new interpretation.
- [upfront] Use feature modules, focused components, and typed hooks with existing dependencies — this improves separation of concerns without introducing routing or state-management migration risk.
- [upfront] Scope recommendation selection to each assistant response and use the normal cart API — the backend remains the source of truth and assistant output is not trusted for cart state.
- [upfront] Treat the design guidelines and static mockups as visual references while preserving current API contracts — the implementation must improve UX without expanding backend scope.
- [phase 1] Keep the existing API client as the transport boundary and put server lifecycle orchestration in hooks — this preserves request schemas while making state transitions independently testable.
- [phase 2] Use CSS custom properties rather than a new styling dependency — the guidelines define a small token set and the repository explicitly avoids new dependencies.
- [phase 3] Keep selection state keyed by assistant request ID — this prevents a later response from changing the batch currently being reviewed.

## Follow-ups
<!-- Out-of-scope discoveries land here during /cook. -->
