---
status: done
created: 2026-12-09
---

# 008 · Project documentation consolidation

## Summary
Consolidate the project's current documentation so a new contributor or reviewer can understand the product, the features already implemented, and how the main components interact. The work will update the repository README and add focused documentation under `docs/`, including a Mermaid system design diagram. The feature inventory will describe verified behavior in the code and tests rather than future roadmap items.

## Goals
- Give the project a concise, accurate overview covering the problem, user experience, stack, local setup, and current boundaries.
- Provide a single inventory of implemented backend, frontend, AI assistant, data, and observability capabilities with pointers to their code or tests.
- Document the runtime architecture and request/data flows between the React app, NestJS API, PostgreSQL, OpenAI integration, Prometheus, and Grafana.
- Make the README and detailed design documents consistent with the current repository and distinguish implemented behavior from out-of-scope roadmap ideas.

## Non-goals
- Do not implement new application behavior, refactor code, or change API contracts.
- Do not document unimplemented roadmap features as if they were available.
- Do not add a new documentation generator, diagram dependency, or external hosting integration.
- Do not replace the existing frontend design guidelines or static mockups.

## Assumptions
- `README.md` remains the primary entry point, while detailed material is organized under `docs/`.
- The implemented-feature inventory is cross-checked against source files, tests, README content, and completed/in-progress specs, but only behavior verified as present in code is listed as implemented.
- Mermaid fenced diagrams are acceptable as source documentation and do not require a committed rendered image.
- The missing `CONTEXT.md` is not a blocker; `/prep` would improve future documentation and implementation tasks.
- Existing setup commands and environment requirements remain authoritative unless the repository clearly contradicts them.

## Open questions
- None

## Phases

### Phase 1 · Current project overview and feature inventory
Goal: A reader can understand what the project is and which user-visible and operational features are currently implemented.

- [x] Create a consolidated project overview document under `docs/` that states the product purpose, supported user flow, technology stack, local services, setup entry points, and explicit current limitations, using `README.md`, `docker-compose.yml`, `api/README`-equivalent setup details, and the app/API package scripts as sources.
- [x] Create an implemented-features inventory under `docs/` covering the catalog, cart, assistant recommendations, AI provider behavior, persistence/migrations/seed data, frontend storefront, admin/metrics, and observability capabilities, with each area tied to its relevant source or test files and without presenting planned work as available.
- [x] Record the distinction between implemented, unavailable, and intentionally out-of-scope behavior, including the no-API-key assistant behavior, backend-owned cart totals/stock enforcement, and the absence of payments/authentication where applicable.

**Done when:** A reviewer can read the new overview and feature inventory without opening the source and accurately identify the product’s implemented capabilities, setup prerequisites, and major limitations.

### Phase 2 · System architecture and interaction flows
Goal: A reader can trace the main runtime components and the important catalog, cart, assistant, and observability interactions.

- [x] Add a Mermaid system design diagram under `docs/design/` showing the React/Vite frontend, NestJS modules/controllers/services, PostgreSQL/TypeORM persistence, OpenAI client boundary, Prometheus metrics, Grafana dashboard, and local Docker Compose relationships.
- [x] Document the primary request flows represented by the diagram: catalog browsing and cart mutation, assistant request/tool/model processing, assistant-originated cart labeling, and metrics collection/admin inspection, using the implemented controllers, services, entities, and tests as evidence.
- [x] Document the key reliability and business-rule boundaries: the backend as source of truth for products, stock, quantities, and totals; validated AI/model outputs; migration/seed requirements; and provider-unavailable behavior.

**Done when:** The architecture page contains a readable Mermaid diagram and accompanying flow descriptions that agree with the current module boundaries and can be followed from frontend entry points to persistence or external services.

### Phase 3 · README integration and documentation consistency
Goal: The repository landing page directs readers to the consolidated documentation while retaining accurate quick-start guidance.

- [x] Update `README.md` with a concise project summary, links to the overview, implemented-feature inventory, and architecture pages, plus a short “current capabilities and boundaries” section aligned with those documents.
- [x] Reconcile duplicated or stale statements in `README.md`, `docs/plan.md`, and the new documentation so implemented behavior is not contradicted by setup instructions, feature status language, or architecture descriptions; preserve `docs/plan.md` as a roadmap where it describes future work.
- [x] Verify all new and changed relative links, referenced paths, commands, endpoint names, and Mermaid component labels against the repository layout and source files.

**Done when:** Starting from `README.md`, a reader can reach every consolidated document, follow the documented setup, and find no contradiction between the overview, feature inventory, architecture diagram, and existing roadmap.

## Decisions
<!-- Filled by /spec for upfront choices and by /cook during implementation. -->
- [upfront] Update the README and add focused documents under `docs/` — this keeps the landing page concise while making the detailed inventory and architecture reusable.
- [upfront] Document implemented behavior only — the requested “features applied” view should not imply that roadmap or incomplete spec work is shipped.
- [upfront] Use Mermaid source in Markdown — it keeps the system design versionable, reviewable, and free of a new generated-asset dependency.
- [upfront] Cross-check code, tests, README, and spec statuses — this reduces the risk of treating an outdated plan or spec as runtime behavior.
- [phase 3] Added an explicit roadmap-status notice to `docs/plan.md` instead of rewriting its future-oriented flows — this preserves planning context while preventing readers from mistaking proposals for shipped behavior.

## Follow-ups
<!-- Out-of-scope discoveries land here during /cook. -->
