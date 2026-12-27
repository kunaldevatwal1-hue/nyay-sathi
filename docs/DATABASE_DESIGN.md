# Nyay Sathi Database Design

The baseline `001_initial.sql` is retained. Incremental migrations `002_lawyer_and_client_foundation.sql` and `003_phase2_domain.sql` add authentication/client fields and Phase 2 domain tables.

## Core ownership

`lawyers` own `clients` and `cases`. Ownership-sensitive queries include `lawyer_id` and are also enforced in repositories/services.

## Main relationships

- Lawyer 1--many Clients
- Lawyer 1--many Cases
- Client 0/1--many Cases (primary client)
- Case 1--many Case Parties
- Cases and Clients many-to-many through `case_clients`
- Case 1--many Hearings
- Case 1--many Orders
- Case 1--many Fees
- Case 1--many Payments
- Case 1--many Sync Logs

## Constraints

- CNR is optional. If supplied it must be 16 alphanumeric characters.
- Imported CNR uniqueness is scoped to lawyer by a partial unique index.
- Hearing and order external references are unique per case/source key where supplied.
- Monetary values use `NUMERIC(14,2)` and non-negative checks.
- Court dates use `DATE`; system timestamps use `TIMESTAMPTZ`.

## Normalization and diary

Hearings preserve history. `cases.next_hearing_date` is a current convenience/cache field; a hearing transaction should keep it synchronized while historical hearing rows remain intact.

## ON DELETE

- Lawyer deletion cascades owned cases, but clients are currently owned by lawyers and use cascade on the migration if FK behavior is configured in baseline.
- Case deletion cascades hearings, parties, orders, fees, payments and sync logs.
- Client removal sets primary case/client references to `NULL` where appropriate.

## Apply

From `backend/`:

```sh
npm run migrate
```

The runner applies `002` and later incremental SQL files and is not a destructive reset.

## Hearing status

Migration `004_hearing_status.sql` adds `hearings.status` (`scheduled`, `completed`, `cancelled`) and a partial unique index preventing duplicate scheduled hearings for the same case/date.

The diary is derived from `hearings`. Completed hearings use `hearing_date` and may point forward through `next_hearing_date`; scheduled hearings use `hearing_date` as the scheduled date.
