# eCourts Live Provider Contract (Required)

Live integration is blocked. No endpoint, credentials or provider authorization are configured. The following contract must be supplied and verified by the provider owner before implementation:

- Provider identity and authorization scope.
- Authentication mechanism (header/cookie/session/other), token acquisition and refresh.
- Exact preview, metadata, party, hearing, order and sync endpoints.
- HTTP method, URL, required headers, query/body schema and example requests.
- CNR format and provider validation rules.
- Response JSON/XML schema for case metadata, parties, hearings and orders.
- Stable external identifiers for hearings and orders.
- Pagination/rate-limit/CAPTCHA rules and permitted automation conditions.
- Timeout/retry expectations and error status mapping.
- Provider terms, data retention, and legal authorization.

The adapter should use `AbortSignal.timeout` or an equivalent bounded timeout, validate every required external field, map provider identifiers to internal external references and remain mock-labelled until live end-to-end verification.

Nyay Sathi must not bypass CAPTCHA, access restrictions or provider authentication.
