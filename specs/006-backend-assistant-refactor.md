---
status: done
created: 2026-12-09
---

# 006 · Backend Assistant Refactor

## Summary
Refactor the backend assistant flow so its orchestration, model/tool loop, catalog recommendation validation, conversation persistence, run recording, and metrics responsibilities are expressed through small, clearly named units. The refactor targets the current concentration of unrelated concerns in `AssistantService`, improving maintainability without changing the assistant's public behavior or business rules.

## Goals
- Make the assistant request lifecycle readable as a short orchestration flow with explicit responsibility boundaries.
- Keep tool-call validation, catalog checks, budget enforcement, persistence, logging, and metrics behavior correct and easy to test independently.
- Preserve existing HTTP response shapes, error behavior, retry and iteration limits, database fields, metrics names/labels, and user-visible messages.
- Reduce test setup complexity by allowing focused unit tests for extracted assistant responsibilities.
- Leave the backend passing focused tests, the full test suite, lint, typecheck, and build.

## Non-goals
- Changing assistant prompts, supported tools, model-provider behavior, retry policy, or iteration limits.
- Changing API contracts, DTOs, entity schemas, migrations, metrics names/labels, or admin run semantics.
- Refactoring unrelated cart, catalog, AI provider, metrics, or frontend modules except for direct dependency updates required by the assistant split.
- Adding dependencies, a new ports-and-adapters architecture, authentication, streaming, or other new capabilities.
- Fixing unrelated pre-existing style or design issues in other backend services.

## Assumptions
- `api/src/assistant/assistant.service.ts` is the primary refactor target because it currently owns the complete request lifecycle and mutable per-request state.
- Focused assistant-specific files may be added under `api/src/assistant/`, following existing NestJS and TypeScript patterns.
- Existing collaborators such as `CatalogService`, `AiService`, `MetricsService`, and TypeORM repositories remain the integration boundaries.
- Existing tests and observable behavior are the compatibility baseline; any behavior that is not covered should be characterized before moving it.
- The refactor can preserve the current default dependency construction used by unit tests, or improve it without changing production dependency injection.

## Open questions
- None.

## Phases

### Phase 1 · Characterize and separate assistant decisions
Goal: establish behavior-locking tests and extract the validation/finalization decisions from the request method while keeping the assistant endpoint working.

- [x] Add focused assistant tests for the existing tool-argument validation, unsupported-tool rejection, iteration exhaustion, recommendation filtering, no-match messaging, budget enforcement, and usage/cost handling; keep tests in `api/src/assistant/assistant.service.spec.ts` or focused assistant test files.
- [x] Extract the catalog recommendation validation and response/business-rule finalization currently embedded in `api/src/assistant/assistant.service.ts` into a small assistant-specific unit with explicit input/output types, including stock checks, totals, no-match handling, and over-budget messaging.
- [x] Update `AssistantService` to delegate recommendation finalization without changing `ChatResponse`, logs, thrown exceptions, saved run data, metrics, or user-visible messages.
- [x] Verify the assistant unit tests and the relevant backend tests pass after the first extraction.

**Done when:** the assistant endpoint still returns the same valid, no-match, over-budget, malformed-tool, and iteration-limit outcomes, while recommendation/business-rule logic is covered independently from the top-level request lifecycle.

### Phase 2 · Isolate the model/tool interaction loop
Goal: make model iterations and tool execution a named, testable responsibility that the top-level service coordinates rather than implements inline.

- [x] Extract the bounded model/tool loop from `api/src/assistant/assistant.service.ts` into a focused assistant-specific collaborator that owns message history, model calls, supported-tool checks, Zod argument validation, catalog searches, tool result messages, and accumulated usage/tool-call counts.
- [x] Define explicit result types for the loop's final model response and accumulated usage so the caller does not depend on mutable service fields such as `hasInputUsage`, `hasOutputUsage`, or `lastCost`.
- [x] Preserve the current five-iteration limit, ordering of assistant/tool messages for multiple tool calls, abort-signal behavior, logging events, and existing `BadRequestException` payloads.
- [x] Add focused unit tests for one final response, multiple tool calls in one iteration, malformed arguments, unsupported tools, and iteration exhaustion.
- [x] Keep `AssistantService.chat` responsible for request identity, lifecycle coordination, conversation writes, run recording, and response delivery while delegating the loop.

**Done when:** the model/tool loop can be tested without invoking the full `AssistantService`, and existing assistant behavior remains unchanged through the service and controller tests.

### Phase 3 · Clarify persistence and lifecycle orchestration
Goal: reduce the remaining service method to a clear request lifecycle while preserving run, conversation, metrics, and error behavior.

- [x] Extract or group the direct assistant lifecycle operations in `api/src/assistant/assistant.service.ts`—conversation/message persistence, assistant-run recording and cost calculation, and metrics emission—behind small assistant-specific methods or collaborators with names that state their responsibility.
- [x] Remove request-scoped mutable state from the singleton service where the extracted results can carry usage/cost information explicitly, without changing cost-status semantics or failed-run recording.
- [x] Update `api/src/assistant/assistant.module.ts` and direct tests for any new providers or constructor dependencies, keeping module boundaries and existing dependency injection patterns intact.
- [x] Add focused tests covering successful completion, failed completion, conversation/message persistence when repositories are available, run recording with known/unknown pricing, and success/error metric emission.
- [x] Run the complete backend validation commands from `api/`: `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build`.

**Done when:** `AssistantService.chat` reads as a small orchestration flow, all existing assistant and admin-run tests pass, and the backend test, lint, typecheck, and build commands succeed without contract or schema changes.

## Decisions
<!-- Filled by /spec for upfront choices and by /cook during implementation. -->
- [upfront] Limit the change to the assistant backend and focused assistant-specific collaborators because the request targets backend maintainability and the current assistant service is the identified concentration point.
- [upfront] Preserve all externally observable behavior, including response/error contracts, business rules, persistence, metrics, and model/tool-loop limits, so this remains a refactor rather than a feature change.
- [upfront] Reuse existing NestJS, TypeORM, Zod, and service patterns; do not add dependencies or introduce a new architectural layer.
- [upfront] Prefer explicit result objects over request-scoped mutable fields when separating the model/tool loop, because the current singleton service stores per-request usage state.
- [upfront] Use focused characterization and unit tests before broad cleanup, then run the full backend checks at the end.
- [phase 1] Extracted catalog validation into an async `RecommendationFinalizer` rather than a pure function because stock and product details are provided by `CatalogService`.
- [phase 2] Wrapped loop failures with partial usage metadata and rethrew the original error from `AssistantService` so failed-run recording retains prior usage without changing HTTP error payloads.
- [phase 3] Kept lifecycle persistence, run recording, and metrics as named private `AssistantService` methods instead of adding another provider because each operation has a single integration boundary.

## Follow-ups
<!-- Out-of-scope discoveries land here during /cook. -->
