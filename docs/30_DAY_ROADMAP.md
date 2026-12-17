# 30-Day Nyay Sathi Roadmap

This roadmap is a suggested implementation sequence, not a claim of completed features. It does not implement future features now.

## Week 1: Foundations

- Day 1: Audit and stabilize the client API; focused tests and documentation.
- Day 2: Establish migrations and a test database for clients.
- Day 3: Centralize client validation and consistent error responses.
- Day 4: Add client repository/service boundaries and delete support.
- Day 5: Authentication foundation and secure password handling.
- Day 6: Lawyer identity extraction and ownership rules.
- Day 7: Client route integration tests and security review.

## Week 2: Core legal records

- Day 8: Cases schema/migrations and routes.
- Day 9: Case CRUD and lawyer isolation.
- Day 10: Hearings schema/migrations and routes.
- Day 11: Hearing CRUD and relationships.
- Day 12: Court orders schema/migrations and routes.
- Day 13: Cross-module integration tests.
- Day 14: API consistency pass.

## Week 3: Integrations and quality

- Day 15: eCourts configuration and safe adapter design.
- Day 16: eCourts read integration (no live-credit calls during development).
- Day 17: Integration error handling and retry policy.
- Day 18: Logging and request correlation.
- Day 19: Database transaction review.
- Day 20: Performance and index pass.
- Day 21: Security hardening and dependency review.

## Week 4: Delivery

- Day 22: Pagination/filtering/search.
- Day 23: API documentation.
- Day 24: Environment and deployment runbook.
- Day 25: Backup and migration procedure.
- Day 26: End-to-end test suite.
- Day 27: Observability and health checks.
- Day 28: User workflow acceptance testing.
- Day 29: Production-readiness checklist.
- Day 30: Demo, retrospective, and prioritized backlog.

## Concepts to understand

- Express routing/middleware and module systems.
- Controllers, repositories, services, and dependency boundaries.
- PostgreSQL migrations, constraints, transactions, and indexes.
- Parameterized SQL and SQL injection.
- Authentication versus authorization.
- Multi-tenant/lawyer data isolation.
- Validation, normalization, and API error contracts.
- HTTP status semantics.
- Node.js test doubles and integration testing.
- Environment/secret handling.
