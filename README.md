# AI-powered shopping cart

## Backend MVP

The NestJS backend uses PostgreSQL as its source of truth. Start the database and API with `docker compose up --build`, then open Swagger at <http://localhost:3000/docs>.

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
