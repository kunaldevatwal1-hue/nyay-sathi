# Interview Preparation

## Authentication

- Why bcrypt? Passwords should not be reversible or stored directly.
- How does JWT authentication work? Login creates a signed token; protected middleware verifies signature and expiry.
- Why `lawyer_id` comes from JWT? Prevents the client from choosing another lawyer's identity.

## PostgreSQL

- Explain primary/foreign keys and referential integrity.
- Explain transactions and rollback.
- Explain `NUMERIC` for money and why balances are calculated.
- Explain indexes and partial unique indexes.
- Explain joins and `string_agg`.

## Architecture

- Routes select controllers; controllers validate/request; repositories execute SQL; services contain cross-repository/domain rules where used.
- Why raw SQL? It matches the project's stack and allows explicit PostgreSQL behavior.

## Diary

- Why no diary table? Hearings are the authoritative schedule/history source.
- How is previous hearing derived? The latest hearing date before the target date.
- How are scheduled and completed hearings distinguished? The hearing `status` and scheduled/completed date semantics.

## 50 Project-Specific Questions

1. **Why does Nyay Sathi use Express?** It provides the HTTP routing/middleware stack used for this modular monolith.
2. **Why raw SQL?** The project uses explicit PostgreSQL queries without an ORM.
3. **What is `pg.Pool`?** A reusable set of PostgreSQL connections.
4. **Why parameterized SQL?** It separates SQL text from values and prevents SQL injection.
5. **What does `lawyer_id` protect?** Lawyer data ownership.
6. **Where is JWT identity read?** In `auth.middleware.js`.
7. **Why not trust frontend lawyer_id?** A caller could choose another lawyer's identity.
8. **What does bcrypt provide?** Adaptive password hashing.
9. **Why 60-character bcrypt hashes?** Standard bcrypt hashes are normally 60 characters.
10. **What is JWT expiration?** A verifier rejects tokens whose `exp` is in the past.
11. **What is a refresh token trade-off?** It can reduce re-login but adds storage/revocation complexity.
12. **Why rate-limit auth?** To slow brute-force attempts.
13. **What is Helmet?** Security response headers middleware.
14. **What is CORS?** Browser cross-origin policy middleware.
15. **What does 401 mean?** Authentication failed or is absent.
16. **What does 403 mean?** Authenticated caller lacks permission.
17. **Why this API often returns 404 for cross-lawyer objects?** It avoids confirming existence to unauthorized lawyers.
18. **What is a repository?** Code that executes persistence SQL.
19. **What is a service?** Domain/application behavior shared around repositories.
20. **What is a controller?** HTTP request/response and status handling.
21. **What is validation?** Checking shape/types/business constraints before persistence.
22. **What is a foreign key?** A referential integrity constraint.
23. **Why `NUMERIC` for money?** Avoid binary floating-point currency errors.
24. **Why calculate outstanding SQL-side?** It avoids stale redundant balances.
25. **What does `SUM` do?** Aggregates values.
26. **What does `COALESCE` do?** Supplies a fallback for NULL.
27. **Why joins?** To combine related normalized records.
28. **What is a transaction?** A unit of SQL statements committed or rolled back together.
29. **Why hearing and case update share a transaction?** They should remain consistent.
30. **What is rollback?** Undoing transaction statements after failure.
31. **What is a partial unique index?** An index that enforces uniqueness only for matching rows.
32. **How are duplicate scheduled hearings prevented?** The `(case_id, hearing_date)` partial index for scheduled status.
33. **Why preserve hearing history?** Historical proceedings/stages must not be overwritten.
34. **How are scheduled/completed hearings distinguished?** By `hearings.status`.
35. **How is previous hearing derived?** Latest earlier hearing date for the case.
36. **Why no diary table?** Hearings are the authoritative normalized source.
37. **How does next hearing reach diary?** Hearing/next-date write updates and diary derives the target date.
38. **What is idempotency?** Repeating an operation should not create duplicates.
39. **How are eCourts cases deduplicated?** Lawyer/CNR lookup and unique constraints/indexes.
40. **How are imported hearings deduplicated?** External reference and/or source/idempotency logic.
41. **Why mock integration is not live verified?** No authorized provider contract/credentials.
42. **What is an adapter?** Converts external provider data to internal shape.
43. **Why validate external responses?** Providers and payloads are untrusted.
44. **What happens on provider timeout?** The request fails and should be logged/rolled back.
45. **Why sync in a transaction?** Case/party/hearing/order writes should be atomic.
46. **How are manual notes preserved?** Sync updates external fields but must not overwrite lawyer-only notes.
47. **What are integration tests?** Tests across HTTP, application and PostgreSQL.
48. **Why a dedicated test database?** Prevent test writes from reaching development/production.
49. **What does migration repeatability mean?** Incremental migrations should safely apply again where supported.
50. **Why not claim production readiness?** This is not a substitute for live-provider verification, full negative coverage, threat modeling and operations review.
