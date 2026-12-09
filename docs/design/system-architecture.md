# System architecture

The application has a React/Vite client, a NestJS API, and PostgreSQL as the
system of record. OpenAI is accessed only through the API's AI client boundary.
Prometheus scrapes API metrics, and Grafana reads Prometheus for the local
operations dashboard.

```mermaid
flowchart LR
  Browser[React frontend]
  Compose[Docker Compose]
  API[NestJS API]
  Catalog[Catalog module]
  Cart[Cart module]
  Assistant[Assistant module]
  Admin[Admin runs]
  Metrics[Metrics module]
  DB[(PostgreSQL)]
  OpenAI[OpenAI API]
  Prom[Prometheus]
  Grafana[Grafana]

  Browser --> API
  API --> Catalog
  API --> Cart
  API --> Assistant
  API --> Admin
  API --> Metrics
  Catalog --> DB
  Cart --> DB
  Assistant --> Catalog
  Assistant --> DB
  Assistant --> OpenAI
  Admin --> DB
  Metrics --> Prom
  Prom --> Grafana
  Compose --> DB
  Compose --> API
  Compose --> Prom
  Compose --> Grafana
```

## Catalog browsing and cart mutation

1. The storefront calls `GET /products` through
   [`app/src/api.ts`](../../app/src/api.ts). The catalog controller delegates
   to `CatalogService`, which applies text, tag, category, dietary, price, and
   stock filters.
2. The API reads products from PostgreSQL through TypeORM. Product identity,
   price, stock, and image URL come from this backend-owned record.
3. Creating or reading a cart uses `POST /carts` and `GET /carts/:id`.
   Add, update, and remove operations use the item endpoints in
   [`cart.controller.ts`](../../api/src/cart/cart.controller.ts).
4. `CartService` loads the product again, checks that the cart is active,
   rejects quantities above current stock, persists the item, and computes the
   response total from product price and quantity. The browser only renders
   this result.

## Assistant request, tool, and model processing

1. The assistant page sends `POST /assistant/chat` with the current cart ID and
   message. `AssistantService` creates a request ID, stores the user message
   when conversation persistence is available, and builds the system/user
   model messages.
2. `ModelToolLoop` calls `AiService` for up to five iterations. The OpenAI
   client exposes only `search_products`; its arguments and the final response
   are checked with the schemas in [`api/src/ai/schemas.ts`](../../api/src/ai/schemas.ts).
3. Each search goes through `CatalogService`, so the model receives compact
   results from the real catalog rather than an independent product list.
4. `RecommendationFinalizer` resolves every proposed product ID again,
   removes missing or insufficient-stock recommendations, and calculates the
   proposed total in code. The service stores run metadata such as latency,
   token counts, tool calls, errors, and known cost.
5. The API returns recommendations, explanations, totals, budget status, and a
   request ID. The frontend can add selected recommendations using the normal
   cart endpoint; there is no direct assistant write path.

### Main assistant sequence

```mermaid
sequenceDiagram
  participant UI as React assistant page
  participant API as AssistantController
  participant Service as AssistantService
  participant Model as ModelToolLoop
  participant AI as AiService
  participant Provider as OpenAI Responses API
  participant Catalog as CatalogService
  participant DB as PostgreSQL

  UI->>API: Send chat request
  API->>Service: Forward cart and message
  Service->>DB: Save user message
  Service->>Model: Start model processing
  Model->>AI: Send messages and tool
  AI->>Provider: Call Responses API
  Provider-->>AI: Tool call or final JSON
  AI-->>Model: Provider response

  alt Model requests product data
    Model->>Catalog: Search with validated arguments
    Catalog->>DB: Query products
    DB-->>Catalog: Matching products
    Catalog-->>Model: Return product results
    Model->>AI: Continue with tool results
    AI->>Provider: Call next model iteration
    Provider-->>AI: Final JSON
    AI-->>Model: Final response
  end

  Model-->>Service: Response and usage
  Service->>Catalog: Resolve IDs and check stock
  Catalog->>DB: Load current products
  DB-->>Catalog: Current records
  Catalog-->>Service: Valid recommendations
  Service->>DB: Save run and response
  Service-->>API: Recommendations and totals
  API-->>UI: Return assistant response
```

### What the AI does

The AI is an interpreter and recommender, not the application's source of
truth. It:

- interprets natural-language intent such as products, dietary constraints,
  quantities, and a budget;
- decides whether it needs to search the catalog and supplies arguments to the
  `search_products` tool;
- uses real catalog results returned by the API to select recommendations and
  explain them;
- produces a structured response containing a message, recommendation IDs,
  quantities, reasons, optional budget, and follow-up text.

The AI does **not**:

- invent product records or decide whether a product is in stock;
- calculate authoritative cart totals;
- write directly to PostgreSQL or mutate a cart;
- bypass schema validation, recommendation finalization, or API errors.

### What the backend does

The backend owns every operation that affects correctness:

1. `AssistantController` exposes the HTTP boundary.
2. `AssistantService` creates request IDs, coordinates persistence and metrics,
   and delegates model work.
3. `ModelToolLoop` limits iterations, validates tool arguments and final model
   output, and executes `search_products` through `CatalogService`.
4. `AiService` owns provider timeout and retry behavior. The OpenAI client
   converts the internal message/tool representation to the Responses API.
5. `RecommendationFinalizer` looks up every returned product ID, removes
   missing or insufficient-stock recommendations, enriches them with current
   name, price, and image data, and computes the proposed total.
6. If the shopper selects recommendations, the frontend calls the regular
   cart endpoint. `CartService` performs the final stock and quantity checks
   before persistence.

This division means the model can make useful decisions without being trusted
with business rules. A provider failure, malformed tool call, invalid model
output, or unavailable product is surfaced as an explicit API outcome rather
than silently converted into a successful-looking recommendation.

## Assistant-originated cart labeling

The frontend's assistant hook sends each selected recommendation to
`POST /carts/:id/items`. When the cart mutation succeeds, it calls
`markAiAdded`, allowing the cart UI to distinguish those items. This is a
presentation marker only: stock checks, quantity checks, persistence, and
totals still run through `CartService`.

## Metrics collection and admin inspection

Every HTTP request passes through `MetricsInterceptor`, which records method,
route, status class, request count, duration, and errors in the in-process
Prometheus registry. Assistant requests add model, token, tool-call, and known
cost counters. Prometheus scrapes `GET /metrics` every 15 seconds according to
[`prometheus.yml`](../../observability/prometheus/prometheus.yml).

Separately, `AssistantService` persists each run in `assistant_runs`.
`GET /admin/assistant-runs` aggregates and paginates those records, while the
React `/admin` view displays the date-range summary and run table. Grafana is
provisioned with Prometheus as its local datasource and reads the resulting
metrics for the **AI Shopping Cart Management** dashboard.

## Reliability and business-rule boundaries

- **Backend authority:** product lookup, stock, quantity limits, cart status,
  and totals are enforced by NestJS services and PostgreSQL constraints.
- **Untrusted model data:** tool arguments and final output are schema
  validated; recommendation IDs and quantities are checked against the
  catalog again before returning them.
- **Provider availability:** OpenAI calls use a timeout and configurable
  retries. Missing credentials or exhausted retries become an explicit
  `503`, while catalog and cart endpoints remain usable.
- **Persistence readiness:** TypeORM synchronization is disabled. A new
  environment must run migrations before the seed; the seed is destructive
  for local catalog data.
- **Observability limits:** metrics are exposed for the local Prometheus
  scrape, and assistant run records support the local admin view. No
  authentication or production access-control layer is implemented.
