# AI-Powered Cart: Project Plan

A portfolio project showing practical AI engineering: a shopping cart where the user describes what they need in natural language and an AI assistant proposes real products from a real catalog.

> **Roadmap status:** This document records the intended roadmap and proposed
> designs. It is not a feature inventory. For behavior verified in the current
> codebase, see the [implemented-feature inventory](./implemented-features.md)
> and [system architecture](./design/system-architecture.md).

**Stack:** Node.js, NestJS, PostgreSQL, TypeORM, React, OpenAI API/SDK.
**Approach:** backend-first, simple first, complexity added in phases.

---

## 1. Goals and non-goals

### Goals
- Demonstrate reliable LLM integration: tool calling, structured outputs, validation, human-in-the-loop.
- Demonstrate AI engineering practice: evals, observability, guardrails, cost tracking.
- Ship a complete, demoable product at each phase.

### Non-goals
- Real payments, shipping, or inventory management.
- Multi-tenant or enterprise auth.
- Fine-tuning or training models.

---

## 2. Key decisions

| Decision | Choice | Reason |
|---|---|---|
| Domain | Groceries / meal planning (proposed) | Natural language clearly beats filters: "tacos for 4 under $30" |
| Build order | Backend first, minimal UI later | Faster iteration; the AI work lives in the backend |
| Core principle | LLM proposes, backend validates, user confirms | Prevents hallucinated products and unwanted cart changes |
| Search (Phase 1) | Plain Postgres search (full-text/ILIKE + filters) | ~200 products does not need vectors yet |
| Search (Phase 3) | pgvector inside the same Postgres | Catalog is structured data; filters + similarity in one SQL query; no sync problem |
| Search design | `ProductSearchService` interface with swappable implementations | Allows comparing Postgres, pgvector, and optionally OpenAI vector stores in evals |
| OpenAI vector stores | Optional experiment only | Built for files, not structured rows; needs price/stock syncing |
| API contract | OpenAPI via `@nestjs/swagger` | Free docs now; typed React client later |
| Dev feedback loop | Swagger UI + tiny CLI chat script + tests/evals | Faster than building a UI to iterate on prompts |

---

## 3. Role of the LLM

The LLM is the **interpreter, planner, and explainer**. It is not the source of truth.

| LLM's job | Backend's job |
|---|---|
| Understand intent ("vegetarian tacos for 4, $30") | Hold the real catalog, prices, stock |
| Turn intent into tool calls (queries, filters, quantities) | Validate every tool argument and run the searches |
| Plan multi-step work (several searches, swaps) | Compute totals and check budgets |
| Choose from results and explain why | Verify every recommended product exists and is in stock |
| Ask clarifying questions, handle refinements | Mutate the cart, only after user confirmation |

**Rules that never change:**
1. The model never invents products. Every product ID it returns is verified against the database.
2. The model never does arithmetic that matters. Totals are computed in code.
3. The model never writes to the cart directly. It creates *proposed actions*; a confirmed action is executed by the normal cart service.
4. Tool arguments and model output are untrusted input and are validated (Zod or DTOs).
5. The assistant is just another client of the cart and catalog services. The cart works without it.

---

## 4. Target assistant flow

The flow below describes the intended end state and includes roadmap items that
are not all implemented yet. Do not use it as an API reference for the current
application.

Example message: *"I'm cooking vegetarian tacos for 4, budget $30."*

1. **Request.** Client calls `POST /assistant/chat` with `{ cartId, message }`.
2. **Context building (no LLM).** Backend assembles: system prompt, cart summary, user preferences (later), last N messages, tool definitions.
3. **First LLM call.** The model decides it needs data and returns tool calls, for example `search_products({ query: "tortillas", diet: "vegetarian" })`, then searches for beans, cheese, salsa, and toppings.
4. **Tool execution (no LLM).** Backend validates arguments, runs searches, returns compact results (id, name, price, stock, tags).
5. **Second LLM call (and more, max ~5 iterations).** The model sees real products, may search again or call `get_cart`, then returns a final structured answer: message, recommendations with reasons, optional follow-up question.
6. **Post-validation (no LLM).** Drop any product ID that does not exist or is out of stock. Compute the total and compare to the budget. Store a pending *proposed action*.
7. **Response.** Client receives text, product cards with reasons, backend-computed total, and the proposed action ID. Messages and the LLM run (tokens, latency, cost) are persisted.
8. **User confirms.** Clicks "Add all" (or edits), calling `POST /assistant/actions/:id/confirm`. The cart service executes it. No LLM involved. Typing "add the first two" in chat creates a new proposed action that still needs confirmation.
9. **Refinement.** "Swap the cheese for a vegan one, cheaper salsa." The flow repeats with the cart in context, so the model proposes *changes* rather than starting over.
10. **Checkout (mock).** Plain endpoint, no AI. Optionally the assistant reviews the cart first ("no drinks, want some?").

### Edge cases
- **Ambiguous request:** ask one clarifying question instead of guessing.
- **Nothing matches:** say so honestly and suggest alternatives; never invent.
- **Out of stock:** propose a substitute found via search.
- **Over budget:** report the real total and suggest cheaper swaps.
- **Off-topic or prompt injection:** refuse politely; tools only expose catalog and cart operations, so there is nothing dangerous to reach.
- **OpenAI error or timeout:** retry with backoff, then return a friendly error; the cart remains usable.

---

## 5. Architecture (NestJS)

| Module | Responsibility |
|---|---|
| `catalog` | Products, categories, `ProductSearchService` |
| `cart` | Carts, items, totals, checkout (mock) |
| `assistant` | Orchestration: prompt building, tool loop, response shaping, proposed actions |
| `ai` | Thin OpenAI wrapper: retries, timeouts, logging, cost tracking |
| `embeddings` | Indexing job and vector search (Phase 3) |
| `users` / `auth` | Anonymous sessions first, JWT later |

### Assistant loop (pseudocode)

```
buildContext(cart, history, prefs)
for i in 1..MAX_ITERATIONS (5):
  response = ai.call(messages, tools)
  if response has tool_calls:
    for each call: validate args -> execute via service -> append result
    continue
  else:
    final = validateOutput(response)   // schema + product ID check + totals
    persist(messages, llm_run, proposed_action)
    return final
return fallbackMessage()
```

### Conventions
- Prompts live in versioned files (`/prompts/system.v1.md`), not inline strings.
- Every LLM call is logged to `llm_runs`.
- Config (model name, max iterations, timeouts) comes from environment variables.
- Assistant code depends on interfaces, so the OpenAI client can be mocked in tests.

---

## 6. Data model (initial)

**products**
- `id`, `name`, `description`, `price` (numeric), `currency`, `category`, `tags` (text[]), `dietary` (jsonb or boolean flags: vegetarian, vegan, gluten_free, ...), `stock` (int), `unit` (e.g. 500g), `embedding` (vector, Phase 3), timestamps

**carts**
- `id`, `user_id` (nullable), `status` (active, checked_out), timestamps

**cart_items**
- `id`, `cart_id`, `product_id`, `quantity`, unique (`cart_id`, `product_id`)

**conversations**
- `id`, `cart_id`, timestamps

**messages**
- `id`, `conversation_id`, `role` (user, assistant, tool), `content`, `tool_calls` (jsonb), `created_at`

**proposed_actions**
- `id`, `conversation_id`, `type` (add, remove, update_quantity), `payload` (jsonb), `status` (pending, confirmed, rejected, expired), timestamps

**llm_runs**
- `id`, `conversation_id`, `model`, `prompt_version`, `prompt_tokens`, `completion_tokens`, `latency_ms`, `cost_usd`, `tool_calls_count`, `error`, `created_at`

**Later:** `users`, `user_preferences` (allergies, diet, budget, brands), `orders`, `order_items`.

Use TypeORM migrations from day one. Never rely on `synchronize: true`.

---

## 7. API contracts (draft)

### Catalog
- `GET /products?query=&category=&diet=&maxPrice=&limit=&offset=`
- `GET /products/:id`

### Cart
- `POST /carts` → create cart
- `GET /carts/:id` → cart with items and computed total
- `POST /carts/:id/items` → `{ productId, quantity }`
- `PATCH /carts/:id/items/:productId` → `{ quantity }`
- `DELETE /carts/:id/items/:productId`
- `POST /carts/:id/checkout` → mock

### Assistant
- `POST /assistant/chat` → `{ cartId, conversationId?, message }` returns the response shape below (SSE streaming variant in Phase 2)
- `GET /assistant/conversations/:id` → message history
- `POST /assistant/actions/:id/confirm`
- `POST /assistant/actions/:id/reject`

### Assistant response shape

Return structured data, not a string, so any client just renders it.

```json
{
  "conversationId": "c_123",
  "message": "Here is a vegetarian taco setup for 4 that fits your budget.",
  "recommendations": [
    {
      "productId": "p_42",
      "name": "Corn tortillas 12pk",
      "price": 3.49,
      "quantity": 2,
      "reason": "Two packs cover 4 people at 3 tacos each."
    }
  ],
  "proposedAction": {
    "id": "a_9",
    "type": "add",
    "items": [{ "productId": "p_42", "quantity": 2 }],
    "status": "pending"
  },
  "totals": { "proposed": 27.40, "cart": 0, "budget": 30, "withinBudget": true },
  "followUp": "Want guacamole or drinks to go with it?"
}
```

---

## 8. Assistant tools

All arguments validated with Zod or class-validator. Tool results are compact JSON.

| Tool | Phase | Purpose | Arguments |
|---|---|---|---|
| `search_products` | 1 | Search the catalog | `query`, `category?`, `diet?[]`, `maxPrice?`, `inStockOnly?`, `limit?` |
| `get_cart` | 2 | Read current cart | none |
| `propose_add` | 2 | Create a pending add action | `items: [{ productId, quantity }]` |
| `propose_remove` | 2 | Create a pending remove action | `productIds[]` |
| `propose_update_quantity` | 2 | Create a pending quantity change | `productId`, `quantity` |
| `get_preferences` | 4 | Read allergies, diet, budget | none |
| `find_substitutes` | 4 | Alternatives for an unavailable item | `productId`, `constraints?` |

Note that the cart tools are named `propose_*`. They only create pending actions. Only the confirm endpoint writes to the cart.

---

## 9. Search abstraction

```ts
interface ProductSearchService {
  search(params: {
    query: string;
    category?: string;
    diet?: string[];
    maxPrice?: number;
    inStockOnly?: boolean;
    limit?: number;
  }): Promise<ProductSearchResult[]>;
}
```

Implementations:
1. `PostgresSearchService` (Phase 1): full-text search or `ILIKE` plus filters.
2. `PgvectorSearchService` (Phase 3): embeddings plus the same filters, and hybrid keyword + semantic ranking.
3. `OpenAiVectorStoreSearchService` (optional experiment): for comparison in the eval suite.

The assistant only depends on the interface, so swapping search needs no changes to the assistant.

---

## 10. Roadmap

Each phase must end with something demoable and tested.

### Phase 0: Foundation (no AI)
**Build**
- NestJS project, TypeORM, Postgres, migrations
- Docker Compose (Postgres, API)
- Seed script (~200 products with categories, prices, tags, dietary flags, stock)
- Catalog and cart endpoints, Swagger UI
- `.http`/Bruno collection

**Done when**
- `docker compose up` gives a working API
- Cart totals and quantity rules are covered by tests

### Phase 1: MVP assistant
**Build**
- `ai` module (OpenAI wrapper with timeout, retry, logging to `llm_runs`)
- `search_products` tool and the assistant loop (max 5 iterations)
- Structured output for the final response
- Post-validation (product exists, stock, totals)
- CLI chat script for iteration
- First versioned system prompt

**Done when**
- "vegetarian tacos for 4, $30" returns only real products with reasons and a correct total
- Assistant loop has tests with a mocked OpenAI client

### Phase 2: Agentic cart actions
**Build**
- `propose_*` tools and `proposed_actions` flow with confirm/reject endpoints
- Conversation persistence and cart-aware context
- SSE streaming

**Done when**
- Refinements ("swap the cheese") work from the CLI and produce correct change proposals
- No cart write is possible without confirmation (covered by tests)

### Minimal frontend checkpoint
- One React page: chat panel, product cards with "Add" buttons, cart panel
- Use a component library (shadcn/ui or Mantine) and a client generated from the OpenAPI spec
- Time-box to one or two focused sessions

### Phase 3: Better retrieval
- pgvector image and extension, `embedding` column, indexing script using OpenAI embeddings
- `PgvectorSearchService` with hybrid search and filters
- Compare against Phase 1 search with the eval set and write up the results

### Phase 4: Personalization
- User preferences (allergies, diet, budget, brands)
- Order history for "the usual"
- Out-of-stock substitution via `find_substitutes`

### Phase 5: Production-grade AI engineering
- Eval suite (30 to 50 prompts) running in CI
- Observability dashboard or report from `llm_runs` (tokens, latency, cost, tool-call counts)
- Guardrails: prompt-injection tests, output validation, off-topic refusal
- Rate limiting, response caching, model fallback

### Phase 6: Stretch
- Multi-step planning ("week of dinners under $100")
- Image input (photo of fridge or recipe)
- Voice input
- Expose the cart as an MCP server

---

## 11. Testing, evals, and observability

### Testing
- Unit tests for cart, search, and validation logic.
- Assistant loop tests with a mocked OpenAI client: fixed tool-call sequences, malformed arguments, max-iteration cutoff, hallucinated product IDs.
- E2E tests for the cart API against a test Postgres.

### Eval suite (start in Phase 1, grow over time)
Each case has a prompt, optional starting cart, and expected behaviors checked by code, not by eye:
- Only real product IDs returned
- Dietary constraints respected (no meat in vegetarian results)
- Budget respected or honestly reported as exceeded
- Correct tool called (for example, a refinement produces a remove + add proposal)
- Refuses off-topic or injection attempts
- Asks a clarifying question for truly ambiguous input

Report pass rate per category and track it across prompt versions and search implementations.

### Observability
- Log each LLM call: model, prompt version, tokens, latency, cost, tool calls, error.
- Add a request ID that links HTTP request, LLM runs, and tool executions.

### Guardrails
- Schema validation on every model output; one repair retry, then a safe fallback.
- Tool allowlist; no tool can touch anything outside catalog and cart.
- User text is never placed in the system prompt.
- Cap message length and conversation history size.

---

## 12. Repository and portfolio deliverables

- README with: problem statement, architecture diagram, demo GIF or video, "design decisions" section.
- One-command setup (`docker compose up`) and a seeded demo.
- Eval results table and a short write-up of failures found and how they were fixed.
- Search comparison table (keyword vs pgvector, optionally OpenAI vector stores): quality, latency, cost.
- Versioned prompts in the repo with a changelog.
- ADRs (short decision records) for the main choices in section 2.

---

## 13. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Scope creep | Finish each phase end to end before the next; phases 0 and 1 are already a complete demo |
| Hallucinated products | Post-validation against the database; tested |
| Runaway cost | Max iterations, token limits, cost logging, a cheap model during development |
| Slow or flaky LLM | Timeouts, retries, friendly fallback, streaming in Phase 2 |
| Prompt regressions | Eval suite and versioned prompts |
| Frontend slows everything down | Backend first; minimal UI against a stable OpenAPI spec |
| Poor seed data makes demos weak | Spend real time on a realistic, well-tagged catalog |

---

## 14. Open decisions

- Final domain (groceries is the working assumption).
- Which OpenAI model for development vs. demos, and whether to use the Chat Completions or the Responses API in the wrapper (verify current docs when starting Phase 1).
- Zod vs. class-validator as the single validation approach.
- Anonymous sessions vs. simple JWT in the first release.
- Currency and units (single currency recommended).

---

## 15. First steps checklist

- [ ] Create repo, NestJS project, Docker Compose with Postgres
- [ ] Configure TypeORM and the first migration (products, carts, cart_items)
- [ ] Write the seed script and generate ~200 realistic products
- [ ] Build catalog and cart endpoints with Swagger
- [ ] Write cart logic tests
- [ ] Add the `ai` module wrapper and `llm_runs` logging
- [ ] Implement `ProductSearchService` (Postgres) and the `search_products` tool
- [ ] Implement the assistant loop and structured response
- [ ] Build the CLI chat script
- [ ] Write the first 10 eval cases

**Next step:** turn Phase 0 and Phase 1 into detailed specs (exact schema, DTOs, tool JSON schemas, system prompt v1).