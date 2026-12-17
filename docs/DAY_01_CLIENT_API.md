# Day 1: Client API Audit and Trace

## Backend folder structure

- `backend/src/app.js`: tracked baseline mounts `"/api/clients"` on the client router. The working-copy modification is the independent in-memory assignment and should not be mistaken for the PostgreSQL implementation.
- `backend/src/server.js`: imports the app, checks PostgreSQL connectivity, then listens on port 3000.
- `backend/src/config/db.js`: creates the `pg` pool from environment variables and exports `pool` and `connectDB`.
- `backend/src/modules/<feature>/`: feature folders for routes/controllers/repositories.
- `backend/src/integrations/ecourts/`: eCourts integration scaffold; empty.
- `backend/database/migrations/`: migration placeholders; all four files are empty.
- `backend/test/`: focused controller tests.

There is no implemented `middlewares/`, `utils/`, `auth/`, or `services/` directory in the current source tree.

## Client files and responsibilities

- `modules/clients/client.routes.js`: Express routes:
  - `GET /`
  - `GET /:id`
  - `POST /`
  - `PATCH /:id`
- `modules/clients/client.controller.js`: HTTP handlers and inline validation; SQL is currently in the controller.
- `modules/clients/client.repository.js`: empty; no repository is wired.
- Validation: inline in `client.controller.js`; no separate validator.
- Authentication: none.

## PostgreSQL `POST /api/clients` lifecycle

The tracked app flow is:

1. `server.js` calls `connectDB()`, then starts Express.
2. `app.js` parses JSON and mounts `clientRoutes` at `/api/clients`.
3. `POST /` in `client.routes.js` dispatches to `postClients`.
4. `postClients` reads `req.body`, validates required `name`, validates an optional 10-digit phone, and checks optional string fields.
5. The controller normalizes name and phone, converts empty optional values to `null`, and calls parameterized `pool.query`.
6. PostgreSQL executes `INSERT ... VALUES ($1,$2,$3,$4) RETURNING *`.
7. On success, the controller returns 201 with `{ message, clients: row }`.
8. Validation errors return 400. Unexpected database/application errors return 500.

The working-copy in-memory assignment at `/api/clients` is separate and is not the PostgreSQL lifecycle above.

## Validation review

The create handler requires a nonblank string name and validates phone as exactly 10 digits when supplied. Optional village/address values are required to be strings when present. Phone numeric values are accepted through `String(phone)`; objects should not be considered valid phone input. Centralized validation and a consistent API error shape are still needed.

Update validation is weaker: optional fields are not all type-checked and `COALESCE` cannot distinguish “not supplied” from an intended `null/empty` clear operation. Unknown fields are ignored. ID format is not validated before SQL.

## Status codes

- Create: 201 success, 400 validation, 500 unexpected failure.
- List/get: 200 success, 404 missing get, 500 failure.
- Update: 200 success after this audit, 404 missing, 400 invalid input, 500 failure.
- Update previously incorrectly returned 201 and could report success for a missing ID.
- Delete is absent.

No 401/403 responses exist because authentication/authorization is absent.

## Isolation and SQL

No lawyer identity is read from a token or request, and no `lawyer_id` constraint appears in the client SQL. Consequently, the implemented client module cannot provide lawyer-specific isolation; every accessible client query is global. This is a critical remaining design/security issue.

Client SQL uses PostgreSQL positional parameters (`$1`, `$2`, ...), so the audited values are not interpolated. SQL text should remain parameterized; user input must not be concatenated into identifiers or query text.

## Tests and changes

No pre-existing test suite was present. Added six synthetic `node:test` cases covering create success/validation, get-by-ID shape, update success, and update missing. `npm test` passes all six. The changes:

- fixed GET-by-ID from an array response to one object;
- corrected missing/error messages;
- fixed update success status from 201 to 200;
- added update 404 handling;
- added create name/phone/optional-string normalization and validation;
- added `npm test`;
- did not modify the user’s in-memory assignment.

## Remaining issues

- Supply and migrate a real client schema.
- Add repository/service boundaries if desired.
- Add authentication and explicit lawyer ownership to schema and queries.
- Validate route IDs and complete update semantics.
- Decide whether phone clearing is supported and implement that explicitly.
- Add route/integration tests and error handling.
- Restore/clarify `app.js` ownership between the learning assignment and PostgreSQL app.
