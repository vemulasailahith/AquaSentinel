# Pending tasks

The core REST API, JPA models, MySQL schema, JWT role checks, and basic service-performance endpoint are implemented. The following work remains for a complete AquaSentinel release.

## High priority

- [ ] Add controller and service integration tests for all documented endpoints.

- [ ] Add authorization tests for reporter, coordinator, technician, missing-token, malformed-token, and wrong-owner cases.

- [ ] Add a dedicated test database profile or Testcontainers setup so tests do not depend on a developer's local MySQL instance.

- [ ] Move database, mail, and JWT secrets out of `application.properties` and load them from environment-specific configuration.

- [ ] Add a database migration tool such as Flyway or Liquibase and replace `spring.jpa.hibernate.ddl-auto=update` for shared environments.

## Issue reporting and media

- [ ] Add multipart upload endpoints for issue photos and technician evidence.

- [ ] Connect `IssueMedia` and resolution evidence to durable image storage.

- [ ] Add reporter endpoints to list their own issues, view issue history, and retrieve media.

- [ ] Add a coordinator validation or clarification workflow for incomplete reports.

- [ ] Define and enforce the complete category, priority, and status vocabularies.

- [ ] Add optimistic locking or a version check to reject stale status updates safely.

## Work orders and lifecycle

- [ ] Add technician endpoints to list assigned work orders.

- [ ] Add reassignment support with an audit event for the previous technician.

- [ ] Define and implement reopening rules, including repeated repair attempts and resolution history.

- [ ] Prevent duplicate-link chains and expose the canonical issue's progress to duplicate reporters.

- [ ] Add due-date and overdue work-order handling.

## Notifications and dashboards

- [ ] Add a notification entity, repository, service, and delivery state if persistent notifications are required.

- [ ] Send notifications after assignment, status changes, resolution, and failed delivery retries.

- [ ] Add dashboard endpoints for role-specific summaries, trends, and location views.

- [ ] Add export endpoints for coordinator-filtered reports.

- [ ] Add stored assignment and submission timestamps so response metrics use explicit business timestamps.

## Authentication and API documentation

- [ ] Add coordinator and technician provisioning instead of changing roles directly in SQL.

- [ ] Add account verification and password reset handling for operational accounts.

- [ ] Add OpenAPI descriptions, request examples, bearer security metadata, and documented error responses.

- [ ] Standardize error response JSON across validation, authorization, conflict, and server errors.

- [ ] Add rate limiting and audit logging for authentication and privileged operations.

## Frontend and delivery

- [ ] Build the React/Vite frontend described in the architecture document.

- [ ] Connect reporter, coordinator, and technician dashboards to the REST API.

- [ ] Add CI builds, database migration execution, and automated test reporting.

- [ ] Add deployment configuration, health checks, structured logs, and monitoring.