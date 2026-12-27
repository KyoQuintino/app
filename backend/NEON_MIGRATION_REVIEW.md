# Neon migration review — AVKI

Branch reviewed: `feature/neon-postgres-migration`

## Current safety state

- MongoDB remains the live source of truth.
- `AVKI_DB_BACKEND` defaults to `mongo`; do not change it before data copy and reconciliation.
- The isolated Neon development branch contains the initial schema/tables; no MongoDB data copy or reconciliation has been run.
- Authentication and role checks must remain on MongoDB for now.
- Do not change production or merge this branch as part of this review.

## Newly confirmed MongoDB dependencies

### Assistant and chat history
`backend/routers/assistant.py` reads the ebook catalog from `db.ebooks`, reads chat history from `db.chat_sessions`, and appends turns with MongoDB's `$push`/upsert behavior. The Neon schema has a `chat_sessions` JSONB table, but there is no repository adapter or route-level Neon path. The current assistant history endpoint also returns only the latest 40 messages. Preserve that response contract and timestamp serialization when implementing the adapter.

### Integrations
`backend/routers/integrations.py` now has a feature-flagged Neon path for spreadsheet settings/catalog reads and imports/exports. Mongo remains the default. Mailchimp and Notion provider calls remain unchanged. Review the row-by-row import transaction behavior and test with a disposable dataset before using it in Preview.

Mailchimp and Notion operations are external provider calls and should remain unchanged. The settings/catalog data access should be routed through shared repository interfaces rather than duplicating database-specific code in the integration router.

### Startup and status endpoints
`backend/server.py` imports the Mongo client and runs `ensure_indexes()` during lifespan startup; shutdown closes the Mongo client. The `/api/status` endpoints still write/read MongoDB. The FastAPI lifespan now checks Neon connectivity when `AVKI_DB_BACKEND=postgres` and disposes the engine on shutdown. Mongo index initialization/client shutdown remain in place during the staged transition. Before any database switch, add a controlled startup health check and shutdown disposal for the Neon engine, while retaining Mongo during transition.

### Authentication and roles
`backend/lib/roles.py` provisions Clerk users, determines the first admin from verified `ADMIN_EMAIL`, and scopes user records by live/preview environment. It uses MongoDB for lookups and writes. Do not migrate `users` or change the auth flow in isolation; a complete adapter must preserve provisioning, environment isolation, and admin-role behavior.

## Contract and implementation risks confirmed

1. The existing `Ebook` Pydantic model includes `on_sale`, `sale_price`, `views`, and `clicks`; the PostgreSQL row model includes these fields. Preserve them in migration and response payloads.
2. `EbookUpdate` permits nullable fields, including `sale_price`; repository updates should validate the allowed field set and preserve intended null semantics.
3. `SiteSettings` includes the flexible editor fields `videos`, `site_content`, `site_brand`, and `site_theme`. Keep all of them during migration and updates. The current Neon settings repository payload is based on defaults; add explicit `updated_at` maintenance and avoid dropping unknown future JSON content.
4. The integration spreadsheet import maps columns into the complete `Ebook` model and updates existing rows by ID or title. A Neon implementation must preserve this matching behavior and counters/IDs.
5. The admin dashboard counts chat sessions, so chat history migration and dashboard counts must be consistent.
6. Mongo unique indexes cover ebook IDs, settings singleton ID, chat session IDs, user IDs, and testimonial IDs. Equivalent Postgres uniqueness is required before cutover.

## Recommended next implementation order

1. Add repository contract tests for ebook and settings create/read/update/delete behavior, including optional/null fields and flexible JSON settings.
2. Implement chat-session repository operations and migrate assistant history without changing the SSE event contract.
3. Implement shared settings/catalog repository use in integrations, preserving Mailchimp/Sheets/Notion provider behavior.
4. Add FastAPI lifespan management for Neon engine and a safe database health check; keep Mongo startup available during dual-read validation.
5. Design and test the complete Clerk user/role adapter separately; do not activate until preview/live environment isolation is verified.
6. Build a repeatable, backed-up Mongo-to-Neon copy and reconciliation process. Compare row counts, IDs, key fields, timestamps, counters, settings JSON, and chat message counts.
7. Run backend tests and deployment Preview checks before considering a controlled cutover.

## Verification status

This document is a source review, not a test report. No Python test suite, build, data migration, Neon cutover, or production deployment was run as part of this review.
