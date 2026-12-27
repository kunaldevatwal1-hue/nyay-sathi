# Postman Testing

1. Import `backend/postman_collection.json`.
2. Import `backend/postman_environment.json`.
3. Start the server with `cd backend && npm start`.
4. Select **Nyay Sathi Test**.
5. Run Authentication -> Register, then Authentication -> Login. Login stores `token` in the collection variable.
6. Run folders in order: Authentication, Clients, Cases, Hearings, Orders, Fees and payments, Digital diary, eCourts mock integration.
7. Requests capture `clientId`, `caseId`, `hearingId`, and `orderId` where test scripts are present.
8. Replace synthetic IDs if running requests independently.

The mock eCourts endpoints are not live provider calls. Do not interpret mock previews/imports as live verification.
