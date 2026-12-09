---
status: done
created: 2026-12-09
---

# 001 · Backend MVP

## Summary
Build the first independently runnable backend in `api/` for an AI-assisted grocery shopping cart. The MVP combines a real PostgreSQL catalog and cart API with an assistant that searches real products, validates model output, and returns structured recommendations. It is backend-only and exposes Swagger plus a small CLI path for iteration; no frontend or authentication is included.

## Goals
- Run the backend independently from `api/` with PostgreSQL and repeatable migrations and seed data.
- Expose catalog and cart operations with server-computed totals and enforced quantity, stock, and product rules.
- Accept a natural-language shopping request and return recommendations containing only validated catalog products.
- Keep the LLM behind a mockable interface using the OpenAI Responses API, with bounded iterations, timeouts/retries, and run metadata.
- Make the assistant response, budget arithmetic, and safety boundaries testable without relying on prompt behavior.
- Provide Swagger documentation, a CLI chat workflow, and a small initial eval set for the backend MVP.

## Non-goals
- React or any other frontend.
- Authentication, users, multi-tenancy, or persistent user preferences.
- Cart mutation through the assistant, proposed actions, confirmation/rejection, or conversation refinement.
- SSE streaming, checkout/payment, shipping, inventory management, embeddings, pgvector, or semantic search.
- Production-grade rate limiting, dashboards, model fallback, or a full CI eval program.

## Assumptions
- The working domain is groceries and meal planning, with one configured currency and anonymous carts.
- The backend lives in `api/`; root-level Docker Compose and project documentation may support it but are not moved into the API application.
- PostgreSQL is the source of truth and TypeORM migrations are used from the first schema; `synchronize: true` is not used.
- The initial catalog is approximately 200 realistic seeded products with categories, tags, dietary flags, prices, units, and stock.
- HTTP contracts use Nest DTOs with `class-validator`; LLM tool arguments and structured output use Zod.
- OpenAI Responses API calls are made through an internal interface, with model and operational limits configured through environment variables.
- Anonymous cart and conversation identifiers are sufficient; authorization is explicitly outside this MVP.
- The assistant may ask a clarifying question or report no matches, but it must not invent products or mutate the cart.

## Open questions
- None.

## Phases

### Phase 1 · Catalog and cart foundation
Goal: deliver a runnable, documented API that can seed a real catalog and create, inspect, and modify carts with correct totals.

- [x] Create the independent NestJS application under `api/` with environment configuration, PostgreSQL/TypeORM wiring, health or readiness behavior, Swagger setup, and scripts for development, build, lint, typecheck, and tests.
- [x] Define the initial product, cart, and cart-item entities and TypeORM migration, including money representation, stock, dietary metadata, timestamps, indexes, and the unique cart/product relationship; explicitly disable schema synchronization.
- [x] Implement a deterministic seed workflow that loads approximately 200 grocery products with valid categories, prices, tags, dietary flags, units, and stock, and document how to run it against local PostgreSQL.
- [x] Implement catalog search and product retrieval endpoints with validated query parameters for text, category, dietary constraints, maximum price, stock filtering, limit, and offset, using an internal `ProductSearchService` boundary and PostgreSQL keyword filtering.
- [x] Implement cart create/read/add/update/remove endpoints with validation for product existence, positive quantities, available stock, cart status, and duplicate items, returning totals computed by backend code.
- [x] Add focused unit tests for cart rules and totals plus API-level tests for catalog and cart behavior, including nonexistent products, invalid quantities, out-of-stock requests, and repeated additions.
- [x] Add root Docker Compose support and concise API setup documentation so `docker compose up` can start PostgreSQL and the backend can be migrated, seeded, and explored through Swagger.

**Done when:** a clean checkout can start PostgreSQL and the API, apply migrations, seed the catalog, and use Swagger or HTTP tests to create a cart, add valid products, reject invalid quantities or unavailable stock, and return a correct computed total.

### Phase 2 · Validated assistant recommendations
Goal: deliver the first end-to-end natural-language assistant flow that searches the real catalog and returns safe, structured recommendations without changing the cart.

- [x] Add the `ai` module and mockable OpenAI Responses API client interface with environment-configured model, timeout, retry/backoff, maximum iteration, token, and message-length limits; record model-call metadata needed for request correlation, latency, tokens, cost, tool-call count, and errors.
- [x] Add the versioned system prompt and `search_products` tool contract, validating all tool arguments with Zod and executing searches only through the catalog service with compact, bounded results.
- [x] Implement `POST /assistant/chat` with anonymous cart context, bounded tool-loop orchestration (maximum five iterations), one structured final response schema, and explicit handling for clarification, no matches, model failure, malformed output, and iteration exhaustion.
- [x] Post-validate every assistant recommendation against the catalog and current stock, remove invalid or unavailable product references, and compute proposed totals, cart totals, budget comparison, quantities, and `withinBudget` in backend code rather than trusting model arithmetic.
- [x] Persist the minimum conversation, message, and LLM-run records needed to trace an assistant request, including prompt version and request ID correlation, while keeping assistant output read-only with respect to the cart.
- [x] Add assistant tests with a mocked LLM for a normal tool-call sequence, malformed tool arguments, hallucinated product IDs, out-of-stock recommendations, budget overage, clarification/no-match responses, OpenAI failure, and maximum-iteration cutoff.
- [x] Add a small CLI chat script and initial eval cases that exercise requests such as vegetarian tacos for four under a budget, checking real product IDs, dietary filtering, honest budget reporting, and refusal of off-topic or prompt-injection requests.

**Done when:** a request such as “vegetarian tacos for 4, budget $30” returns a documented structured response containing only real in-stock products, backend-computed totals and budget status, and no cart mutation; the assistant test suite passes with no live LLM dependency.

## Decisions
<!-- Filled by /spec for upfront choices and by /cook during implementation. -->
- [upfront] Scope the MVP to the plan's Phase 0 foundation plus Phase 1 assistant, excluding the frontend and Phase 2 cart actions.
- [upfront] Keep the backend as an independently runnable NestJS application under `api/` so later clients can consume a stable API contract.
- [upfront] Use the OpenAI Responses API behind an internal interface so provider calls are mockable and replaceable.
- [upfront] Use class-validator for HTTP DTOs and Zod for untrusted LLM tool arguments and structured output.
- [upfront] Use anonymous carts and conversations for the MVP; authentication is a later capability.
- [upfront] Enforce business rules in services and post-validation code; prompts are not a source of truth.
- [phase 1] Kept Docker Compose and project-level documentation at the repository root, while placing the complete independently runnable NestJS application, manifests, tests, prompts, evals, and scripts under `api/`.
- [phase 2] Kept the OpenAI integration behind an internal `ResponsesClient` interface so production uses the live provider while tests replace it with deterministic mocks.
- [phase 2] Implemented the `ResponsesClient` with the OpenAI Responses API and kept provider calls replaceable through the same interface; missing credentials fail explicitly while catalog and cart remain available.
- [phase 2] Stored assistant conversation, message, and run metadata in dedicated PostgreSQL tables while leaving cart writes exclusively in `CartService`; assistant recommendations remain read-only.

## Follow-ups
