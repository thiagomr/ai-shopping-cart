

https://github.com/user-attachments/assets/a9ef416f-7757-4542-acb4-2c61e0f198ed



# AI-powered shopping cart

AI Shopping Cart is a grocery storefront where shoppers browse a real
catalog, manage an anonymous cart, and ask an assistant for validated product
recommendations. PostgreSQL is the source of truth for products, stock, cart
quantities, and totals; the model can propose, but it cannot bypass backend
rules.

## Portfolio project

This is a portfolio project created to demonstrate the design and
implementation of an AI-powered shopping experience. It was entirely
developed using [spec-sous](https://github.com/thiagomr/spec-sous), my
specification-driven development (SDD) framework.

## Documentation

- [Project overview](docs/project-overview.md): product purpose, user flow,
  stack, local setup, and current boundaries.
- [Implemented feature inventory](docs/implemented-features.md): verified
  catalog, cart, assistant, frontend, persistence, admin, and observability
  behavior.
- [System architecture](docs/design/system-architecture.md): Mermaid
  component diagram and request/data flows.
- [Project plan](docs/plan.md): roadmap and proposed future work, not an
  inventory of currently available features.

## Current capabilities and boundaries

The React/Vite app supports catalog browsing, filters, cart mutations,
assistant recommendations, assistant-added cart labeling, and an admin view
of assistant operations. The NestJS API provides catalog, cart, assistant,
admin-runs, health, Swagger, and Prometheus endpoints. The assistant requires
`OPENAI_API_KEY`; without it, catalog and cart requests continue to work but
assistant requests return `503 Service Unavailable` after retries.

Authentication, payments, checkout, shipping, inventory reservation, direct
assistant cart tools, and streaming are not implemented.

## Quick start

The complete setup and service details are in the
[project overview](docs/project-overview.md). The root Docker Compose stack
starts PostgreSQL, the API, Prometheus, and Grafana:

```sh
docker compose up --build
```

Open Swagger at <http://localhost:3000/docs>, Prometheus at
<http://localhost:9090>, or Grafana at <http://localhost:3001>. Grafana is
configured for anonymous read-only access for local development, and its
provisioned dashboard is named **AI Shopping Cart Management**.

For local development:

```sh
cd api
cp .env.example .env
npm install
```

From `api/`, with PostgreSQL available from the repository root:

```sh
docker compose -f ../docker-compose.yml up -d db
npm run migration:run
npm run seed
npm run start:dev
```

The catalog is available at `GET /products`, and carts support `POST /carts`, `GET /carts/:id`, and item add/update/remove endpoints. Cart totals are computed by the backend and quantities cannot exceed stock. Schema synchronization is disabled; migrations are required.

`npm run seed` resets the local catalog and dependent anonymous cart/conversation data before inserting the deterministic sample products. Do not run it against data you need to preserve.

The seed contains exactly 50 curated grocery products across the supported categories. Product image URLs are part of the backend-owned product contract and must remain public HTTPS URLs; the frontend uses them for product cards and details. The seasonal banner image is separate marketing artwork and is not product data.

To apply the product image contract and seed a clean local catalog:

```sh
docker compose -f ../docker-compose.yml up -d db
npm run migration:run
npm run seed
```

The image migration intentionally fails when existing products cannot be populated with valid curated URLs. For a disposable local database, recreate the database before running migrations and the seed.

The assistant uses the OpenAI Responses API when `OPENAI_API_KEY` is configured in `api/.env`. Without a key, the API still starts and catalog/cart endpoints work, but assistant requests return `503 Service Unavailable` after the configured retries.
