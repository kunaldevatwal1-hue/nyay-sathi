# Nyay Sathi Backend Guide

## Request flow

Route -> authentication middleware (where protected) -> validator/controller -> repository -> PostgreSQL.

## Authentication

Registration hashes the password with bcrypt and inserts the lawyer. Login compares bcrypt and signs a JWT. Protected routes verify the JWT and put the authenticated lawyer ID on `req.lawyer`.

Actual files:

- [auth.service.js](/Users/kunaldevatwal/nyay-sathi/backend/src/modules/auth/auth.service.js)
- [auth.repository.js](/Users/kunaldevatwal/nyay-sathi/backend/src/modules/auth/auth.repository.js)
- [auth.middleware.js](/Users/kunaldevatwal/nyay-sathi/backend/src/middlewares/auth.middleware.js)

## Transactions

Transactional repositories use `withTransaction(work)` from `config/db.js`; it owns `BEGIN`, `COMMIT`, `ROLLBACK`, and release. Early returns commit through the helper.

Hearing creation/update with `next_hearing_date` inserts a scheduled hearing in the same transaction. Repeating the same date is conflict-safe. Correcting a next date leaves the old scheduled row.

## Diary

The diary is derived from hearings, not stored redundantly. It lists each hearing by its own `hearing_date`; cancelled hearings are excluded. Upcoming is `>=` Asia/Kolkata today and historical is `<=` today.

## eCourts

There is no authorized live provider endpoint or credential in the project. [ecourts.provider.js](/Users/kunaldevatwal/nyay-sathi/backend/src/modules/ecourts/ecourts.provider.js) is a mock-labelled adapter. Mock preview/import/sync require `ECOURTS_MOCK=1`.

## Environment-specific databases

`dotenv/config` loads variables in [db.js](/Users/kunaldevatwal/nyay-sathi/backend/src/config/db.js). A process environment variable already set before import takes precedence over a dotenv file in the normal dotenv behavior used here. Integration tests parse `.env`, set `DB_NAME=nyay_sathi_test`, and refuse to start unless `current_database()` is exactly `nyay_sathi_test`.

`database/migrations/run.mjs` is the shared migration runner for development and test. Test migration loads `.env.test` and invokes the same `runMigrations()` function. Applied filenames are tracked in `schema_migrations`; an existing database with `lawyers` but no migration table has `001_initial.sql` marked applied instead of rerun.

Use `.env.test.example` as a template. Never point the test harness at `nyay_sathi_learning` or production.

## Test commands

```sh
cd backend
npm run test:unit
npm run test:integration
npm test
```

`npm test` runs all remaining unit, validator and integration tests. Integration tests use `nyay_sathi_test`, start Express on an ephemeral local port, and truncate only test tables.

## Seven-day learning plan

1. Trace Express startup, environment loading, pool creation and migrations.
2. Explain route/controller/repository boundaries and parameterized SQL.
3. Trace registration/login/JWT middleware and ownership checks.
4. Study hearings transactions and the scheduled/completed state.
5. Study fees aggregates, NUMERIC and outstanding calculation.
6. Trace diary joins and previous-hearing derivation.
7. Study eCourts mock adapter, idempotency, tests and live-provider blockers.
