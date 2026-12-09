# Project overview

AI Shopping Cart is a grocery storefront in which a shopper can browse a real
catalog, manage an anonymous cart, and ask an assistant for product
recommendations. The assistant searches the backend catalog and returns
validated recommendations; the backend remains responsible for product data,
stock, quantities, and totals.

## Supported user experience

1. Start the local stack and open the React storefront.
2. Browse or search grocery products, filter by category, diet, price, and
   stock, and add products to an anonymous cart.
3. Increase, decrease, or remove cart items. The API returns the cart with a
   backend-computed total.
4. Open **Ask FreshCart** and describe what to cook or which groceries to
   find. The assistant can search the catalog, explain recommendations, and
   report a proposed total.
5. Add selected recommendations through the normal cart API. Assistant-added
   products are visually marked in the cart.
6. Open **Admin** to inspect assistant request counts, outcomes, latency,
   tokens, tool calls, and known costs for a UTC date range.

## Technology stack

| Area | Technology | Repository location |
| --- | --- | --- |
| Storefront | React 19, Vite, TypeScript | [`app/`](../app/) |
| API | NestJS 11, TypeScript | [`api/src/`](../api/src/) |
| Persistence | PostgreSQL 16, TypeORM migrations | [`api/src/database/`](../api/src/database/) |
| AI integration | OpenAI Responses API with a validated tool loop | [`api/src/ai/`](../api/src/ai/), [`api/src/assistant/`](../api/src/assistant/) |
| API documentation | NestJS Swagger | [`api/src/main.ts`](../api/src/main.ts) |
| Metrics | Prometheus exposition and a NestJS interceptor | [`api/src/metrics/`](../api/src/metrics/) |
| Dashboard | Grafana provisioning and a read-only local dashboard | [`observability/`](../observability/) |

## Local services and setup

The root [`docker-compose.yml`](../docker-compose.yml) defines:

- PostgreSQL on `localhost:5432`
- the API on `localhost:3000`
- Prometheus on `localhost:9090`
- Grafana on `localhost:3001`

The API and app are separate npm projects. Install dependencies in each
directory:

```sh
cd api
cp .env.example .env
npm install

cd ../app
npm install
```

With Docker available, initialize the database and start the API:

```sh
cd api
docker compose -f ../docker-compose.yml up -d db
npm run migration:run
npm run seed
npm run start:dev
```

Start the Vite app from a second terminal:

```sh
cd app
npm run dev
```

The API exposes Swagger at <http://localhost:3000/docs>. Prometheus and
Grafana are available at the ports above when the full compose stack is
running. `npm run seed` truncates products and dependent anonymous cart and
conversation data before inserting the deterministic catalog, so it is for
disposable local data.

## Current boundaries

- The API is the source of truth for product identity, prices, stock,
  quantities, and cart totals. The browser and model cannot bypass those
  checks.
- Database schema synchronization is disabled. Migrations must run before
  seeding or using the API.
- The seed contains 50 curated grocery products with backend-owned public
  HTTPS image URLs.
- The assistant requires `OPENAI_API_KEY` in `api/.env`. Without a key, the
  API and catalog/cart endpoints still start, while assistant requests retry
  and then return `503 Service Unavailable`.
- Assistant recommendations are proposals only. The frontend adds selected
  products through the ordinary cart endpoint; there is no assistant-side
  direct database mutation.
- There is no authentication, payment processing, checkout workflow, shipping,
  or inventory reservation in the implemented application.

The detailed capabilities and source evidence are listed in the
[implemented-feature inventory](./implemented-features.md). Runtime structure
and request flows are described in the
[system architecture](./design/system-architecture.md).
