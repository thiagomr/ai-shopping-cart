# Implemented feature inventory

This inventory describes behavior present in the current source and tests. The
roadmap in [`docs/plan.md`](./plan.md) is intentionally not treated as an
implementation checklist.

## Catalog

- `GET /products` searches products by text, category, dietary flags, maximum
  price, stock availability, limit, and offset.
- `GET /products/:id` returns one product or `404`.
- Search uses PostgreSQL `ILIKE`, tags, lightweight synonym aliases, and
  relevance ordering. Products include name, description, price, currency,
  category, tags, dietary data, unit, stock, and image URL.
- Catalog behavior and deterministic seed size are covered by
  [`catalog-seed.spec.ts`](../api/src/database/catalog-seed.spec.ts) and
  [`catalog.service.ts`](../api/src/catalog/catalog.service.ts).

## Cart

- `POST /carts` creates an active anonymous cart.
- `GET /carts/:id` returns items and a total calculated from current product
  prices.
- `POST /carts/:id/items`, `PATCH /carts/:id/items/:productId`, and
  `DELETE /carts/:id/items/:productId` add, update, and remove items.
- The service rejects quantities above stock, rejects inactive carts, and
  prevents operations on missing carts or items.
- These rules are tested in
  [`cart.service.spec.ts`](../api/src/cart/cart.service.spec.ts) and are
  implemented in [`cart.service.ts`](../api/src/cart/cart.service.ts).

## Assistant recommendations

- `POST /assistant/chat` accepts a cart ID, an optional conversation ID, and a
  message.
- The model can call only the validated `search_products` tool. The loop
  supports multiple searches and stops at the configured maximum of five
  iterations.
- Final model output is validated with a schema. Recommendations are resolved
  against the catalog, filtered to in-stock quantities, enriched with current
  product data, and totaled in backend code.
- The response reports no matches, budget overages, a request ID, and proposed
  totals when applicable.
- User and assistant messages plus each model run are persisted when the
  corresponding repositories are available.
- The loop, finalizer, pricing, and service behavior are covered by
  [`model-tool-loop.spec.ts`](../api/src/assistant/model-tool-loop.spec.ts),
  [`recommendation-finalizer.spec.ts`](../api/src/assistant/recommendation-finalizer.spec.ts),
  [`pricing.spec.ts`](../api/src/assistant/pricing.spec.ts), and
  [`assistant.service.spec.ts`](../api/src/assistant/assistant.service.spec.ts).

## AI provider behavior

- [`OpenAiResponsesClient`](../api/src/ai/openai-client.ts) is the external
  provider boundary. It uses the OpenAI Responses API, strict JSON-schema
  output, and a single catalog search tool.
- [`AiService`](../api/src/ai/ai.service.ts) applies configurable retries and
  timeout handling. When `OPENAI_API_KEY` is absent or all attempts fail, it
  raises `503 Service Unavailable` rather than returning fabricated assistant
  data.
- Provider behavior, output mapping, and unavailable-key behavior are covered
  by [`openai-client.spec.ts`](../api/src/ai/openai-client.spec.ts) and the
  assistant service tests.

## Persistence, migrations, and seed data

- PostgreSQL stores products, carts, cart items, conversations, assistant
  messages, and assistant runs through TypeORM entities.
- [`InitialSchema`](../api/src/database/migrations/1700000000000-InitialSchema.ts)
  creates the core tables and constraints. The product image migration
  requires an empty catalog before adding the non-null image URL column.
  Assistant cost status and indexes are added by the later migration.
- [`seed.ts`](../api/src/database/seed.ts) truncates the catalog with cascade
  and inserts the 50-product [`catalogSeed`](../api/src/database/catalog-seed.ts).
- [`app.module.ts`](../api/src/app.module.ts) disables TypeORM synchronization
  and automatic migration execution; setup must run migrations explicitly.

## Frontend storefront

- The Vite React app provides `/shop`, `/cart`, `/assistant`, `/admin`,
  `/review`, and `/confirmation` views with client-side navigation. Review
  uses the server-backed cart total and carries AI-origin labels into an
  in-memory confirmation snapshot. Confirming removes active cart items,
  creates a fresh anonymous cart, clears transient AI markers, and never sends
  payment or order requests.
  views with client-side navigation.
- The storefront fetches the catalog, maintains a locally stored anonymous
  cart ID, and delegates cart mutations to the API.
- Catalog filters, product cards, cart quantity controls, assistant
  recommendation selection, and assistant-added product highlighting are
  implemented under [`app/src/features/`](../app/src/features/).
- Frontend API types and endpoint calls are centralized in
  [`app/src/api.ts`](../app/src/api.ts). UI behavior is covered by
  [`App.test.tsx`](../app/src/App.test.tsx) and
  [`api.test.ts`](../app/src/api.test.ts).

## Admin and metrics

- `GET /admin/assistant-runs` returns paginated assistant runs, date-range
  filtering, outcome counts, token totals, tool-call totals, and known costs.
- The `/admin` page presents those values and operation history for a selected
  UTC date range.
- `GET /metrics` exposes Prometheus text-format metrics. The HTTP interceptor
  records request counts, status classes, durations, and errors; assistant
  requests additionally record model, token, tool-call, and known-cost
  counters.
- The API metrics implementation is in [`api/src/metrics/`](../api/src/metrics/)
  and the admin implementation is in
  [`admin-runs.service.ts`](../api/src/assistant/admin-runs.service.ts).

## Unavailable and out of scope

Implemented behavior should not be confused with planned behavior in
[`docs/plan.md`](./plan.md):

- No authentication or user accounts are implemented.
- No payments, order checkout, shipping, or inventory reservation are
  implemented.
- No assistant confirmation/rejection action API, direct assistant cart tool,
  SSE streaming, conversation-history endpoint, embeddings, vector search, or
  multi-tenant preferences are implemented.
- The no-key assistant fallback is an explicit provider-unavailable error,
  not an offline recommendation mode.
- The backend, not the browser or prompt, enforces stock, quantity limits, and
  totals.

