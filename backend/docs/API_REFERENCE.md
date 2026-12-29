# Nyay Sathi API Reference

All protected endpoints require `Authorization: Bearer <JWT>`.

## Authentication

- `POST /api/auth/register` — `{name,email,password,phone?}`
- `POST /api/auth/login` — `{email,password}`
- `GET /api/auth/me`

## Clients

- `POST /api/clients`
- `GET /api/clients?search=&page=&limit=`
- `GET /api/clients/:id`
- `PATCH /api/clients/:id`
- `DELETE /api/clients/:id`

## Cases

- `POST /api/cases`
- `GET /api/cases?search=&court=&status=&page=&limit=`
- `GET /api/cases/:id`
- `PATCH /api/cases/:id`
- `DELETE /api/cases/:id`

## Hearings

- `POST /api/cases/:caseId/hearings`
- `PATCH /api/cases/:caseId/hearings/:hearingId`
- `GET /api/cases/:caseId/hearings`
- `GET /api/hearings/upcoming?from=&to=`

`next_hearing_date` must be after `hearing_date`. A scheduled hearing row is inserted in the same transaction. Repeating the same next date does not duplicate it. Correcting a next date leaves the old scheduled row; the old row is not deleted.

## Orders

- `POST /api/cases/:caseId/orders`
- `GET /api/cases/:caseId/orders`
- `GET /api/cases/:caseId/orders/:orderId`
- `PATCH /api/cases/:caseId/orders/:orderId`
- `DELETE /api/cases/:caseId/orders/:orderId`

## Fees and payments

- `POST /api/cases/:caseId/fees` — `{agreed_amount,description?}`
- `POST /api/cases/:caseId/payments` — `{amount,payment_date,payment_method?,fee_id?}`
- `GET /api/cases/:caseId/payments`
- `GET /api/cases/:caseId/fees/summary`
- `GET /api/clients/:clientId/fees/summary`

One fee row is stored per case. Posting a fee again upserts that case's fee. Client summaries include cases linked through `cases.client_id` or `case_clients`, counting each case once.

## Diary

- `GET /api/diary?date=YYYY-MM-DD&court=`
- `GET /api/diary/today`
- `GET /api/diary/upcoming`
- `GET /api/diary/historical`
- `GET /api/diary/range?from=YYYY-MM-DD&to=YYYY-MM-DD`

The diary is derived from `hearings`, `cases`, and `case_parties`; it is not stored in a redundant diary table.

## eCourts

No live provider is configured. Mock preview, import and sync require `ECOURTS_MOCK=1`.

- `GET /api/ecourts/preview/:cnr`
- `POST /api/ecourts/import` — `{cnr}`
- `POST /api/ecourts/cases/:id/sync`
- `GET /api/ecourts/cases/:id/sync-history`

Client create/update accepts optional `notes`.
