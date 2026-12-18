# AquaSentinel next actions

Work through these actions in order. Check an item off when it is implemented and verified.

Core application checkpoint: React/Vite workspaces are integrated with Spring Boot. All 34 backend tests pass on H2 and an isolated MySQL database, and four browser tests pass against the compiled React application and persistent local demo backend. The browser workflow covers reporting, triage, assignment, repair updates, resolution, reload, and saved feedback. Registration/OTP, invalid login, session expiry, and mobile layout are verified. The frontend dev server is stopped.

## Build the application

- [x] Review the existing entities, repositories, services, and REST endpoints; fill gaps needed by the primary workflow.
- [x] Complete database persistence for issue reporting, triage, assignment, technician updates, resolution, and feedback (verified through API tests on H2).
- [x] Add the React/Vite frontend forms for registration, login, issue reporting, triage, assignment, repair updates, and feedback.
- [x] Build role-specific reporter, coordinator, and technician dashboards.
- [x] Connect frontend forms and dashboards to the Spring Boot REST APIs.
- [x] Enforce input validation, role permissions, ownership checks, and allowed status transitions.
- [x] Return consistent, meaningful error responses for invalid input, forbidden actions, conflicts, and missing records.
- [x] Configure and run the application against a test database; verify create, read, update, and relationship behavior through the API.
- [x] Add automated tests for the main workflow, validation, persistence, and role-based access.
- [ ] Commit completed work in small, descriptive Git commits that show development progress.

## Verify the delivery checklist

- [x] User registration and login work, and protected actions respect user roles (automated API tests; email delivery is mocked).
- [x] Database operations work through the application (API tests on MySQL and browser workflow on persistent H2).
- [x] At least one complete primary business workflow works end to end: reporter submits an issue, coordinator assigns it, technician updates and resolves it, and reporter leaves feedback.
- [x] Frontend forms and role-specific dashboards work.
- [x] REST APIs are integrated with the frontend.
- [x] Input validation and meaningful error handling are verified.
- [ ] Git history contains commits showing development progress.

## Additional release work

- [ ] Add multipart upload endpoints for issue photos and technician evidence, and connect them to durable storage.
- [x] Add reporter endpoints to list personal issues and retrieve issue details and history with ownership checks.
- [ ] Add authorized issue media retrieval.
- [x] Add technician endpoints to list assigned work orders and retrieve assigned work details.
- [ ] Support coordinator reassignment with an audit event.
- [x] Prevent duplicate-link chains and duplicate marking of issues with existing work orders.
- [x] Expose canonical repair status to reporters of duplicate issues; original ownership and history remain protected.
- [ ] Define reopening and repeated repair rules.
- [x] Define and enforce category, priority, and status vocabularies (see `testing.md` for the implemented API rules).
- [ ] Add optimistic locking for concurrent updates.
- [x] Create an isolated MySQL database from the SQL schema and run all 34 API/security/persistence tests against it.
- [ ] Apply and verify upgrades against any existing deployment database; `database/upgrade-validation.sql` is provided for review.
- [x] Validate assignment due dates and show role-specific overdue repair totals.
- [ ] Add persistent notifications and delivery retries if required by the product.
- [ ] Complete coordinator analytics and filtered report export.
- [ ] Record explicit submission and assignment timestamps for reliable performance metrics.
- [ ] Provision coordinators and technicians through a controlled process; add account recovery flows.
- [ ] Move database, mail, and JWT secrets from `application.properties` into environment-specific configuration.
- [ ] Add Flyway or Liquibase migrations and stop using Hibernate schema updates in shared environments.
- [ ] Add OpenAPI descriptions, request examples, bearer authentication metadata, and documented errors.
- [ ] Add CI builds, test reporting, deployment configuration, health checks, structured logs, and monitoring.
