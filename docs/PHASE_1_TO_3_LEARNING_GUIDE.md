# Nyay Sathi Phase 1–3 Learning Guide

This guide describes the backend as actually implemented in this repository. It is not a generic Express guide.

## 1. What the backend is

Nyay Sathi is an Express 5 modular monolith using JavaScript ES modules, PostgreSQL and raw `pg` SQL. [server.js](/Users/kunaldevatwal/nyay-sathi/backend/src/server.js) loads environment variables, starts [app.js](/Users/kunaldevatwal/nyay-sathi/backend/src/app.js), and verifies PostgreSQL through [db.js](/Users/kunaldevatwal/nyay-sathi/backend/src/config/db.js).

### Actual project structure

```text
backend/
  database/migrations/
    001_initial.sql
    002_lawyer_and_client_foundation.sql
    003_phase2_domain.sql
    004_hearing_status.sql
    005_lawyer_relationship_integrity.sql
    run.mjs
    run.test.mjs
  src/
    app.js
    server.js
    config/db.js
    middlewares/auth.middleware.js
    modules/
      auth/
      cases/
      clients/
      diary/
      ecourts/
      fees/
      hearings/
      orders/
  test/unit/
  test/integration/
```

## 2. Database

The implemented domain uses 10 tables:

1. `lawyers`
2. `clients`
3. `cases`
4. `case_parties`
5. `case_clients`
6. `hearings`
7. `orders`
8. `case_fees`
9. `payments`
10. `case_sync_logs`

### Schema summary

| Table | Important columns | Relationships |
|---|---|---|
| lawyers | id PK, name, email UNIQUE, phone, password_hash, timestamps | owns clients/cases |
| clients | id PK, lawyer_id FK, name, phone, location fields, notes, timestamps | belongs to lawyer |
| cases | id PK, lawyer_id FK, client_id nullable FK, CNR and court metadata, status/stage/next date, source/sync timestamps | belongs to lawyer |
| case_parties | id PK, case_id FK, client_id nullable FK, party_name/type/advocate/address | normalized case parties |
| case_clients | case_id FK, client_id FK, composite PK | many-to-many case/client |
| hearings | id PK, case_id FK, hearing_date/status/stage/proceedings/next date/notes/source/external reference | case history |
| orders | id PK, case_id FK, date/title/type/summary/document/source/external reference | case orders |
| case_fees | id PK, case_id FK, agreed_amount NUMERIC | agreed fees |
| payments | id PK, case_id FK, fee_id FK, amount NUMERIC, date/method | case payments |
| case_sync_logs | id PK, case_id FK, status, timestamps, error | sync attempts |

### ER diagram

```mermaid
erDiagram
  lawyers ||--o{ clients : owns
  lawyers ||--o{ cases : owns
  clients o|--o{ cases : primary_client
  cases ||--o{ case_parties : has
  clients o|--o{ case_parties : may_link
  cases ||--o{ case_clients : associated
  clients ||--o{ case_clients : associated
  cases ||--o{ hearings : history
  cases ||--o{ orders : has
  cases ||--o{ case_fees : has
  cases ||--o{ payments : receives
  case_fees o|--o{ payments : may_apply
  cases ||--o{ case_sync_logs : logs
```

Migration `005` adds PostgreSQL triggers preventing a case, case-party or case-client link from combining records owned by different lawyers. It also checks that a payment fee belongs to the payment's case.

## 3. Authentication flow

Actual files:

- [auth.routes.js](/Users/kunaldevatwal/nyay-sathi/backend/src/modules/auth/auth.routes.js)
- [auth.controller.js](/Users/kunaldevatwal/nyay-sathi/backend/src/modules/auth/auth.controller.js)
- [auth.service.js](/Users/kunaldevatwal/nyay-sathi/backend/src/modules/auth/auth.service.js)
- [auth.repository.js](/Users/kunaldevatwal/nyay-sathi/backend/src/modules/auth/auth.repository.js)
- [auth.middleware.js](/Users/kunaldevatwal/nyay-sathi/backend/src/middlewares/auth.middleware.js)

Registration: route -> controller -> `auth.service.register` -> bcrypt hash -> repository insert. Login: route -> controller -> `auth.service.login` -> repository lookup -> bcrypt compare -> `jwt.sign` using `JWT_SECRET` and `JWT_EXPIRES_IN`.

Protected request: route middleware `authenticate` -> read `Authorization: Bearer` -> `jwt.verify` -> set `req.lawyer.id` from JWT `sub`. The lawyer ID supplied in a request body is not trusted.

## 4. Request lifecycle

Example client create:

```text
POST /api/clients
  -> client.routes.js
  -> authenticate
  -> client.controller.create
  -> client.validator.validateCreateClient
  -> client.service.createClient
  -> client.repository.createClient
  -> parameterized pg INSERT
```

Controllers handle HTTP/status. Repositories execute SQL. Services are thin or used for auth/domain behavior. Validation normalizes inputs before persistence.

## 5. Important SQL

### Lawyer-scoped client lookup

[client.repository.js](/Users/kunaldevatwal/nyay-sathi/backend/src/modules/clients/client.repository.js):

```sql
SELECT * FROM clients
WHERE id = $1 AND lawyer_id = $2
```

The two parameters prevent another lawyer's client ID from being returned.

### Hearing with case ownership

[hearing.repository.js](/Users/kunaldevatwal/nyay-sathi/backend/src/modules/hearings/hearing.repository.js) joins hearings to cases and filters `cases.lawyer_id`. The repository starts a PostgreSQL transaction, verifies the owned case, inserts/updates the hearing, updates the case's stage/next date, and commits or rolls back together.

### Fee summary

[fee.repository.js](/Users/kunaldevatwal/nyay-sathi/backend/src/modules/fees/fee.repository.js) uses subqueries and `SUM`, for example:

```sql
COALESCE((SELECT SUM(f.agreed_amount) FROM case_fees f
          WHERE f.case_id=c.id),0) total_fees
```

Outstanding is `total_fees - total_paid` in the repository response, not stored redundantly.

## 6. Digital diary

[diary.repository.js](/Users/kunaldevatwal/nyay-sathi/backend/src/modules/diary/diary.repository.js) derives diary rows from hearings and cases. It is not a separate diary table.

The target date is a hearing date or `next_hearing_date`. Previous hearing date is the latest hearing date before the target. Party names come from `case_parties` using `string_agg`. Court and date filters are parameterized. Scheduled/completed state is represented by `hearings.status`, while historical stage/notes remain on each hearing row.

## 7. Transactions and idempotency

Hearing and eCourts import code uses `BEGIN`, `COMMIT`, and `ROLLBACK`. eCourts party/hearing/order inserts use existence checks/external-reference uniqueness. Lawyer/CNR unique index prevents duplicate cases per lawyer.

Concurrent duplicate imports/hearing scheduling can still lose one request to a database unique violation; the database prevents duplicates, although HTTP currently may expose 500 for an unhandled unique violation. This is a remaining defect to improve to 409/duplicate-safe handling.

## 8. Testing architecture

- Unit tests: `test/unit/*.test.js`
- Integration tests: `test/integration/*.test.js`
- Integration test requires `.env.test`, forces `DB_NAME=nyay_sathi_test`, checks `current_database()` before the truncate/writing operation, then starts Express on an ephemeral port.
- `.env.test` and `.env` are Git-ignored; `.env.test.example` is allowed.

## 9. Complete 42-route inventory

Protected means JWT unless marked public.

| # | Method | Endpoint | Purpose | Auth |
|---|---|---|---|---|
1|GET|`/api/health`|Health|Public|
2|GET|`/api/db-test`|PostgreSQL check|Public|
3|POST|`/api/auth/register`|Register lawyer|Public/rate limited|
4|POST|`/api/auth/login`|Login|Public/rate limited|
5|GET|`/api/auth/me`|Profile|Protected|
6|POST|`/api/clients`|Create client|Protected|
7|GET|`/api/clients`|Search/paginate|Protected|
8|GET|`/api/clients/:id`|Get client|Protected|
9|PATCH|`/api/clients/:id`|Update client|Protected|
10|DELETE|`/api/clients/:id`|Delete client|Protected|
11|POST|`/api/cases`|Create case|Protected|
12|GET|`/api/cases`|Search/filter/paginate|Protected|
13|GET|`/api/cases/:id`|Get case|Protected|
14|PATCH|`/api/cases/:id`|Update case|Protected|
15|DELETE|`/api/cases/:id`|Delete case|Protected|
16|POST|`/api/cases/:id/clients/:clientId`|Associate client|Protected|
17|GET|`/api/cases/:id/clients`|List case clients|Protected|
18|POST|`/api/cases/:id/parties`|Add party|Protected|
19|GET|`/api/cases/:id/parties`|List parties|Protected|
20|POST|`/api/cases/:caseId/hearings`|Create hearing|Protected|
21|PATCH|`/api/cases/:caseId/hearings/:hearingId`|Update hearing|Protected|
22|GET|`/api/cases/:caseId/hearings`|History|Protected|
23|GET|`/api/hearings/upcoming`|Upcoming hearings|Protected|
24|POST|`/api/cases/:caseId/orders`|Create order|Protected|
25|GET|`/api/cases/:caseId/orders`|List orders|Protected|
26|GET|`/api/cases/:caseId/orders/:orderId`|Get order|Protected|
27|PATCH|`/api/cases/:caseId/orders/:orderId`|Update order|Protected|
28|DELETE|`/api/cases/:caseId/orders/:orderId`|Delete order|Protected|
29|POST|`/api/cases/:caseId/fees`|Set fee|Protected|
30|POST|`/api/cases/:caseId/payments`|Record payment|Protected|
31|GET|`/api/cases/:caseId/payments`|Payment history|Protected|
32|GET|`/api/cases/:caseId/fees/summary`|Case fee summary|Protected|
33|GET|`/api/clients/:clientId/fees/summary`|Client fee summary|Protected|
34|GET|`/api/diary/`|Selected/range/court diary|Protected|
35|GET|`/api/diary/today`|Today|Protected|
36|GET|`/api/diary/upcoming`|Upcoming|Protected|
37|GET|`/api/diary/historical`|Historical|Protected|
38|GET|`/api/diary/range`|Range|Protected|
39|GET|`/api/ecourts/preview/:cnr`|Mock preview|Protected|
40|POST|`/api/ecourts/import`|Mock import|Protected|
41|POST|`/api/ecourts/cases/:id/sync`|Mock sync|Protected|
42|GET|`/api/ecourts/cases/:id/sync-history`|Sync history|Protected|

### Example request/response

Registration:

```http
POST /api/auth/register
{"name":"Test Lawyer","email":"test@example.test","password":"StrongPass123","phone":"9876543210"}
```

Success `201` contains lawyer public fields, not `password_hash`.

Create hearing:

```http
POST /api/cases/1/hearings
Authorization: Bearer <JWT>
{"hearing_date":"2026-05-15","status":"scheduled","case_stage":"Arguments"}
```

Success `201` contains the hearing row. Duplicate scheduled `(case_id, hearing_date)` is prevented by a partial unique index.

Diary:

```http
GET /api/diary?date=2026-06-05
Authorization: Bearer <JWT>
```

Response is an array of derived rows containing case ID, hearing date, case number, CNR, court, party names, stage, next date and notes where applicable.

## 10. Project-specific interview questions

1. Why use `lawyer_id` in ownership-sensitive SQL? To prevent cross-lawyer access even if object IDs are guessed.
2. Why parameterize SQL? Values are separate from SQL text and cannot change query structure.
3. Why bcrypt? Passwords should not be reversible and should use a password-specific adaptive hash.
4. Why JWT `sub`? It carries the authenticated identity that middleware places on `req.lawyer`.
5. Why 401 vs 404? 401 means missing/invalid authentication; 404 can avoid confirming existence of another lawyer's object.
6. Why `NUMERIC`? Money must not use binary floating-point rounding.
7. Why balances are calculated? Avoid stale redundant stored balances.
8. Why transactions for hearing writes? Hearing and case cached current values should commit together.
9. Why preserve hearing history? Court proceedings and stages are time-specific records.
10. Why no diary table? Hearings are the normalized authoritative schedule/history source.
11. How is previous hearing derived? Latest hearing date before selected target date.
12. What is a partial unique index? It applies uniqueness only to rows matching a predicate.
13. What does `005` protect? Cross-lawyer primary/client/party relationships and fee/payment consistency.
14. What is idempotency? Repeating an import should not create duplicate logical records.
15. Why mock eCourts is not live verified? No authorized contract or credentials.
16. What are the test database safeguards? Test-only environment and `current_database()` guard before truncate/write.
17. How are external hearing/order duplicates prevented? External references/source/idempotency plus constraints/checks where applicable.
18. Why not claim production readiness? Authorization and negative/concurrency coverage continue to need hardening; live provider is unavailable.

## 11. Phase 4: legal PDF generation plan (approval required)

Do not implement until approved. Proposed later scope:

1. Choose a PDF library and license/security review.
2. Define authorized templates and immutable court-document data.
3. Add storage abstraction and document metadata tables through incremental migration.
4. Add document generation service/controller/routes with lawyer ownership.
5. Generate from authorized case/hearing/order snapshots, not arbitrary HTML from users.
6. Sanitize filenames and user text, enforce size/timeouts and temp-file cleanup.
7. Add download authorization and audit logs.
8. Test PDF structure, ownership, repeatability and cleanup.
9. Do not implement frontend, PDF, RAG or other scope until this plan is approved.
