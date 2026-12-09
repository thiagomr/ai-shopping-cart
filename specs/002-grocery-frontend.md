---
status: done
created: 2026-12-09
---

# 002 · Grocery storefront frontend

## Summary
Build a React + Vite + TypeScript storefront in `app/` that makes the existing catalog, cart, and assistant API useful through a polished grocery-shopping experience. Users can discover and filter products, create and manage an anonymous cart, and ask the assistant for grocery recommendations that can be added individually or all at once. The client must expose API failures and loading/empty states clearly without reimplementing backend business rules.

## Goals
- Provide a responsive, accessible grocery website experience under `app/`.
- Let users search and filter the catalog, inspect product details, and add valid products to the cart.
- Create and persist an anonymous cart identifier for the browser session and support viewing, quantity changes, and item removal.
- Provide an assistant chat surface that sends requests for the active cart and renders messages, recommendations, budget information, clarification/no-match responses, and errors.
- Allow individual assistant recommendations or all valid recommendations to be added through the existing cart item endpoint.
- Keep API access typed, configurable by environment, and testable independently from presentation components.
- Give users explicit loading, empty, retry, validation, and network-error feedback with keyboard-friendly controls.

## Non-goals
- Backend changes to add checkout, authentication, user accounts, assistant conversation history endpoints, streaming, or assistant-specific cart action endpoints.
- Payment, shipping, inventory reservation, order management, or persistent user preferences.
- Replacing server-side validation or calculating authoritative cart totals in the browser.
- A production deployment pipeline, analytics, or a full design-system abstraction.

## Assumptions
- The existing API remains the source of truth and exposes `GET /products`, `GET /products/:id`, `POST /carts`, `GET /carts/:id`, `POST /carts/:id/items`, `PATCH /carts/:id/items/:productId`, `DELETE /carts/:id/items/:productId`, and `POST /assistant/chat`.
- The app creates an anonymous cart on first use and stores only its returned UUID in browser storage; an invalid or unavailable stored cart can be replaced by creating a new cart.
- Product and cart response shapes follow the current Nest services/entities, including product `id`, `name`, `description`, `price`, `currency`, `category`, `tags`, `dietary`, `unit`, `stock`, and cart items with product and quantity.
- Assistant recommendations include verified `productId`, `name`, `price`, `quantity`, and `reason`; adding a recommendation uses the normal cart item API rather than trusting assistant totals.
- Vite development uses a proxy for the API, while the API base URL is configurable for other environments and those environments provide the required CORS policy.
- Standard React/Vite/TypeScript tooling and a focused component/API test runner are acceptable implementation dependencies.

## Open questions
- None.

## Phases

### Phase 1 · Catalog and cart storefront
Goal: deliver a usable grocery browsing flow that creates an anonymous cart and supports all catalog and cart mutations through typed API calls.

- [x] Scaffold the React + Vite + TypeScript application entirely under `app/`, including scripts, environment configuration for the API base URL, development proxy configuration, and the initial accessible page shell.
- [x] Implement typed catalog and cart API clients for product search/detail, cart creation/read, item add/update, and item removal, with explicit non-2xx error handling and request state boundaries.
- [x] Build the responsive catalog view with search, category/diet/price/stock filters, product cards or rows, product detail presentation, pagination or load-more behavior, and clear loading, empty, and retry states.
- [x] Build the cart surface with active item quantities, server-returned totals/currency, stock-aware controls, remove actions, empty state, pending mutation feedback, and recovery when the stored cart cannot be loaded.
- [x] Add focused tests for API request/response mapping and the catalog/cart behaviors, including cart initialization, filtering, add/update/remove actions, disabled or invalid quantity controls, and surfaced API failures.

**Done when:** a clean browser session can load products, filter the catalog, create an anonymous cart, add a product, change its quantity, remove it, and display the server-computed cart total while showing useful loading, empty, and error states.

### Phase 2 · Assistant shopping flow
Goal: add an assistant experience connected to the active cart that turns validated recommendations into ordinary cart mutations.

- [x] Implement the typed assistant chat client and assistant panel, sending `{ cartId, conversationId?, message }` and rendering the returned message, follow-up/clarification state, recommendations, budget totals, and request errors.
- [x] Add conversation state for the current browser session, submit/loading behavior, retry behavior, accessible message semantics, and protection against submitting blank or overlong messages.
- [x] Render recommendation cards with product identity, reason, quantity, price, budget context, and availability-aware action states; support adding one recommendation and adding all valid recommendations through the cart item API.
- [x] Reconcile successful recommendation additions with the cart view and handle partial failures explicitly without presenting failed additions as completed.
- [x] Add focused tests for assistant request payloads, response rendering, clarification/no-match and over-budget states, individual/add-all actions, duplicate/addition failures, and cart refresh after successful mutations.

**Done when:** a user can ask the assistant for groceries for the active cart, see the structured response and budget status, add one or all verified recommendations, and observe the updated server-backed cart without relying on assistant arithmetic.

### Phase 3 · Grocery UX hardening
Goal: make the complete storefront reliable and pleasant across supported screen sizes and common failure conditions.

- [x] Apply the grocery visual system across the app (responsive layout, typography, color, imagery treatment, product/cart/assistant hierarchy, focus states, and mobile navigation or drawer behavior) without hiding functional status feedback.
- [x] Add shared empty, loading, retry, and error presentation patterns where they reduce inconsistent behavior, while keeping domain API logic outside presentation components.
- [x] Verify keyboard navigation, labels, focus management for cart/assistant surfaces, semantic status announcements, color contrast, and responsive behavior at mobile and desktop breakpoints.
- [x] Add end-to-end or integration coverage for the primary flow from catalog search through assistant recommendation add, cart refresh, and recoverable API failure; document `app/` setup and API configuration.
- [x] Run the app's lint, typecheck, test, and production build commands and fix only issues introduced by the frontend implementation.

**Done when:** the documented commands build and test `app/`, and a keyboard user can complete the catalog-to-assistant-to-cart flow on mobile and desktop with clear feedback for success, empty results, loading, and recoverable failures.

## Decisions
<!-- Filled by /spec for upfront choices and by /cook during implementation. -->
- [upfront] Keep all frontend source, configuration, tests, and documentation changes under `app/`; consume the existing API rather than expanding backend scope.
- [upfront] Use React + Vite + TypeScript because the requested deliverable is a standalone React frontend and the API is already independently runnable.
- [upfront] Use the catalog-led layout with a cart surface and assistant panel so every existing API capability is discoverable without making the assistant the only shopping entry point.
- [upfront] Add assistant recommendations through normal cart endpoints and refresh server state; the client never treats model-provided totals or product availability as authoritative.
- [upfront] Use an environment-configurable API URL with a local Vite proxy; deployment environments are responsible for allowing the configured frontend origin.
- [phase 1] Added the frontend as an isolated `app/` package with its own Vite, test, lint, and typecheck scripts because the existing root contains only the API package.
- [phase 2] Kept assistant conversation history in the current browser view and omitted `conversationId` on subsequent requests because the existing assistant response does not return the created conversation identifier.
- [phase 2] Added recommendation mutations sequentially so partial add-all failures can be reported while preserving successful server responses in the cart.

## Follow-ups
<!-- Out-of-scope discoveries land here during /cook. -->
