---
status: in-progress
created: 2026-12-09
---

# 005 · Observability and AI Admin

## Summary
Add application observability for HTTP and AI operations, expose it to Prometheus, and provide a Grafana management dashboard covering request volume, errors, latency, AI activity, tokens, and cost. Extend the client with an admin area where operators can inspect AI operations and costs with date-range filters and pagination. The existing `assistant_runs` records remain the source of detailed AI operation history, while metrics provide aggregate operational visibility.

## Goals
- Operators can run the API, Prometheus, and Grafana together through Docker Compose.
- Prometheus can scrape request, error, latency, AI request, token, and cost metrics from the API.
- Grafana provides a usable management dashboard for HTTP health and AI operations/cost trends.
- The client exposes an Admin menu entry and an admin panel showing AI operation history, cost, model, token, latency, tool-call, status, and timestamp information.
- Admin history supports explicit date-range filtering and server-side pagination.
- AI cost values are calculated server-side from a configured model pricing table, with unknown pricing represented explicitly rather than silently reported as zero.

## Non-goals
- Introducing a general authentication or authorization system.
- Building infrastructure monitoring for the host, container runtime, PostgreSQL, or external provider beyond application-level metrics.
- Retention jobs, automatic deletion, or archival of historical AI operation records.
- Editing prompts, models, pricing, carts, or AI operations from the admin panel.
- Replacing the existing shopping, cart, or assistant user experiences.

## Assumptions
- The current application is single-user/local-admin and the admin route is not protected by authentication in this feature.
- `assistant_runs` is retained as the detailed operation history; operators can query all history using date filters and pagination.
- The existing `cost_usd` column is populated from the server-side pricing policy and may require a migration or related schema change.
- A model pricing configuration will cover known input/output token rates; records for unknown models expose an unknown/unpriced state and remain visible.
- Grafana and Prometheus are added as local services in the repository's existing `docker-compose.yml`, with dashboard/provisioning files checked into the repository.
- Management views use UTC timestamps and a documented default time window when no date range is supplied.
- Metrics use bounded labels such as route, method, status class, model, and outcome; request IDs and user-provided prompt text are not metric labels.
- No `CONTEXT.md` exists currently; running `/prep` would improve future implementation context.

## Open questions
- None.

## Phases

### Phase 1 · Instrumented AI operations
Goal: make backend HTTP and AI behavior observable and queryable through tested application contracts.

- [x] Add a metrics module and `/metrics` endpoint that records HTTP request count, error count, latency, AI request count, AI success/error outcomes, token usage, tool calls, and cost with bounded labels, plus tests for metric emission and endpoint output.
- [x] Add server-side model pricing configuration and calculate `cost_usd` from input/output token usage for each `assistant_run`, preserving an explicit unknown-pricing state and covering known, missing-usage, unknown-model, and failed-run cases with unit tests.
- [x] Add a paginated AI operations admin API backed by `AssistantRun`, including UTC date-range filtering, stable ordering, summary totals, and the fields needed by the client; validate query parameters and cover success and invalid-range cases with controller/service tests.
- [x] Add or update the TypeORM migration and entity/query indexes needed to persist and efficiently filter the operation data without enabling schema synchronization.

**Done when:** the API exposes a tested Prometheus scrape endpoint and tested admin operations/summary endpoints that return paginated AI history and aggregate metrics for a requested date range, while assistant requests continue to succeed and record measured usage/cost.

### Phase 2 · Prometheus and Grafana management dashboard
Goal: operators can start the observability stack locally and view the backend's management metrics without manual dashboard construction.

- [x] Add Prometheus configuration and Docker Compose wiring to scrape the API metrics endpoint, with health checks, persistent configuration, and documented local startup behavior.
- [x] Add Grafana provisioning for the Prometheus datasource and a version-controlled dashboard covering request rate, error rate, latency percentiles, AI request volume/outcomes, token usage, tool calls, and AI cost trends, with useful time-window and model filters where supported.
- [x] Verify the Compose configuration and dashboard datasource/panel queries against the running API/Prometheus stack, and document the local Grafana/Prometheus URLs and required environment assumptions.

**Done when:** `docker compose up --build` starts the API, Prometheus, and Grafana; Prometheus reports the API target up; and Grafana loads the provisioned dashboard with populated panels after representative HTTP and assistant traffic.

### Phase 3 · Client admin panel
Goal: operators can navigate from the client to a usable AI operations and cost view.

- [x] Add typed client API methods for the admin operations and summary endpoints, including date-range, page, and page-size parameters and explicit unknown-cost/status fields.
- [x] Add an Admin navigation entry and route in the client using existing routing patterns, with a management summary section and paginated AI operation table showing timestamp, request ID, model, status/error, latency, tool calls, tokens, and cost.
- [x] Add date-range controls, pagination controls, loading/empty/error states, and accessible labels; keep the existing shop, cart, and assistant routes unchanged.
- [x] Add focused frontend tests for navigation, filtered admin requests, rendered operation/cost data, pagination, and API error/empty states, then run the client typecheck, lint, and test suite.

**Done when:** a user can select Admin, choose a date range, see summary AI metrics and operation costs, move between pages, and receive clear loading, empty, or error feedback without regressions in existing client tests.

## Decisions
<!-- Filled by /spec for upfront choices and by /cook during implementation. -->
- [upfront] Use a local/admin route without authentication because the current application has no auth system and the requested scope is observability, not access control.
- [upfront] Use a server-side model pricing table and expose unknown pricing explicitly so management totals are not misleading.
- [upfront] Retain all operation history and provide date-range filtering plus pagination instead of adding retention/deletion behavior.
- [upfront] Deploy Prometheus and Grafana through the existing Docker Compose setup.
- [upfront] Limit the first dashboard to application HTTP and AI operations/costs, excluding host and database infrastructure metrics.
- [phase 1] Used `@prometheus-io/client` for registry, label handling, and exposition rather than maintaining a hand-rolled Prometheus formatter.
- [phase 1] Store nullable `cost_usd` with an explicit `cost_status` so missing usage and unknown models cannot be reported as zero.
- [phase 2] Use a Prometheus histogram for HTTP latency so Grafana can calculate percentile queries from exported buckets.
- [phase 3] Keep the existing pathname-based client router and combine the admin list response with its server-provided summary to avoid introducing a routing or data-fetching dependency.

## Follow-ups
<!-- Out-of-scope discoveries land here during /cook. -->
