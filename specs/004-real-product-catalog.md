---
status: done
created: 2026-12-09
---

# 004 · Real product catalog with imagery

## Summary
Replace the current generated product fixtures and frontend category-image substitution with a curated catalog of exactly 50 recognizable grocery products. Each product will carry a required `imageUrl` owned by the backend contract, so catalog cards and product details render product-specific data returned by the API rather than mocked frontend product imagery. The existing catalog filtering and pagination behavior remains available, while the initial storefront request displays all 50 seeded products.

## Goals
- Seed exactly 50 deterministic, recognizable grocery products with useful names, descriptions, prices, units, categories, tags, dietary metadata, stock, and stable HTTPS image URLs.
- Make `imageUrl` required in the product persistence model and every catalog/product-detail response.
- Render product cards and product details using the backend-provided product image URL, with no category-based product-image fallback in the frontend.
- Keep category/banner artwork that represents non-specific marketing imagery separate from product imagery.
- Preserve validated catalog filters, pagination, cart behavior, and assistant product identity while updating their product shape dependencies.
- Verify the seeded catalog count, image contract, API response shape, frontend request size, and visible product imagery with focused tests.

## Non-goals
- Integrating a runtime third-party product catalog or live inventory/pricing provider.
- Downloading image binaries into the repository or building an image proxy/CDN.
- Adding authentication, checkout, inventory reservation, product administration, product editing, or a product-management API.
- Changing catalog search semantics, cart business rules, assistant behavior, or the existing category taxonomy beyond what is needed to represent the 50 curated products.
- Redesigning non-product seasonal/banner artwork.

## Assumptions
- “Real data” means a repository-maintained deterministic seed list of recognizable grocery products, not a runtime external catalog API.
- Public HTTPS image URLs are acceptable for this project and are stable enough for seeded demo data; the seed list will identify the source URL per product.
- Exactly 50 products is the target seed size, and the frontend will request `limit=50` for the initial catalog while the API continues to enforce its existing maximum and offset behavior.
- Existing database installations are expected to apply a new migration; applied migrations will not be edited.
- The current category values (`produce`, `pantry`, `dairy`, `bakery`, and `beverages`) remain the supported catalog categories.
- Product images are required for product cards and detail views; category/banner images may continue to be static frontend artwork because they do not claim to represent a specific catalog item.

## Open questions
- None.

## Phases

### Phase 1 · Backend image contract and curated seed
Goal: make the backend persist and deterministically serve a complete 50-product catalog with required product imagery.

- [x] Add a non-null `imageUrl` column to the `Product` entity and create a forward TypeORM migration that preserves existing product rows only if they can be populated with valid URLs, otherwise fails explicitly rather than creating incomplete products.
- [x] Replace the generated loop in `api/src/database/seed.ts` with a checked-in curated dataset of exactly 50 products covering the supported categories and complete product fields, including HTTPS `imageUrl` values, realistic descriptions/prices/units, tags, dietary flags, and valid stock.
- [x] Keep seeding deterministic and idempotent by truncating/reloading the catalog, and add backend tests that assert exactly 50 products are created, every image URL is HTTPS, required fields are populated, categories are valid, and no duplicate product identity is introduced.
- [x] Update backend catalog/search result mappings and focused API tests so both `GET /products` and `GET /products/:id` expose `imageUrl` without changing filtering, pagination, cart, or assistant validation behavior.

**Done when:** a migrated and seeded backend returns exactly 50 curated products, every product has a non-empty HTTPS `imageUrl`, and catalog/detail API tests verify the field while existing catalog/cart tests continue to pass.

### Phase 2 · Backend-driven product imagery in the storefront
Goal: make the initial storefront display the 50 backend products and use each product’s returned image URL for product-specific visuals.

- [x] Add required `imageUrl` to the frontend `Product` type and update API fixtures/tests and any assistant/cart product fixtures so the client contract is complete and type-safe.
- [x] Update the catalog API request to explicitly load all 50 products initially while retaining the existing filter parameters and server-side limit/offset contract.
- [x] Replace category-based product-card image selection in `app/src/features/catalog/CatalogSection.tsx` with `product.imageUrl`, preserving category/banner artwork only for non-product presentation and keeping meaningful image alt behavior.
- [x] Update catalog/component tests to verify a backend-provided product URL is rendered for cards and details, category changes do not substitute a mock product image, and missing/failed image rendering has an explicit accessible behavior without silently inventing product data.

**Done when:** a clean frontend session requests `limit=50`, renders the returned catalog, and each product card/detail surface uses that product’s backend `imageUrl`; frontend tests pass without category URLs being used as product imagery.

### Phase 3 · Catalog verification and documentation
Goal: make the real-data workflow reproducible and protect the backend/frontend contract from regression.

- [x] Document the curated catalog seed workflow, image URL ownership/stability expectations, migration/seed commands, and the distinction between backend product imagery and retained non-product banner artwork in the relevant setup documentation.
- [x] Add or update an end-to-end contract check covering seeded product count, `imageUrl` presence in list/detail responses, initial frontend request size, and rendering of a representative product image.
- [x] Run the smallest relevant API and app checks, then the full repository test, lint, typecheck, and build commands; fix only regressions caused by the catalog/image change.

**Done when:** a clean checkout can migrate and seed the database, documented commands expose 50 image-backed products, and the repository’s required API/app validation commands pass.

## Decisions
<!-- Filled by /spec for upfront choices and by /cook during implementation. -->
- [upfront] Use a curated repository seed rather than a runtime external catalog — this keeps the demo deterministic, testable, and independent of a third-party API.
- [upfront] Store public HTTPS image URLs on each product and require `imageUrl` in the entity/API/frontend types — product identity and imagery must come from the backend source of truth.
- [upfront] Seed exactly 50 products and request all 50 initially from the frontend — this meets the requested catalog size while preserving the API’s existing pagination capability for future growth.
- [upfront] Retain category/banner artwork only for non-product visuals — removing product-image mocks should not unnecessarily remove unrelated marketing artwork.
- [phase 1] Added a forward migration that fails when a non-empty legacy catalog cannot supply curated image URLs, rather than backfilling incomplete product records.
- [phase 2] Rendered an explicit accessible “Image unavailable” state on image errors instead of substituting category artwork or inventing product imagery.

## Follow-ups
<!-- Out-of-scope discoveries land here during /cook. -->
