# AquaSentinel next actions

Work through these actions in order. Check an item off when it is implemented and verified.

## Build the application

- [ ] Review the existing entities, repositories, services, and REST endpoints; fill gaps needed by the primary workflow.
- [ ] Complete database persistence for issue reporting, triage, assignment, technician updates, resolution, and feedback.
- [ ] Add the React/Vite frontend forms for registration, login, issue reporting, triage, assignment, repair updates, and feedback.
- [ ] Build role-specific reporter, coordinator, and technician dashboards.
- [ ] Connect frontend forms and dashboards to the Spring Boot REST APIs.
- [ ] Enforce input validation, role permissions, ownership checks, and allowed status transitions.
- [ ] Return consistent, meaningful error responses for invalid input, forbidden actions, conflicts, and missing records.
- [ ] Configure and run the application against a test database; verify create, read, update, and relationship behavior through the API.
- [ ] Add automated tests for the main workflow, validation, persistence, and role-based access.
- [ ] Commit completed work in small, descriptive Git commits that show development progress.

## Verify the delivery checklist

- [ ] User registration and login work, and protected actions respect user roles.
- [ ] Database operations work through the application.
- [ ] At least one complete primary business workflow works end to end: reporter submits an issue, coordinator assigns it, technician updates and resolves it, and reporter leaves feedback.
- [ ] Frontend forms and role-specific dashboards work.
- [ ] REST APIs are integrated with the frontend.
- [ ] Input validation and meaningful error handling are verified.
- [ ] Git history contains commits showing development progress.

## Additional release work

- [ ] Add multipart upload endpoints for issue photos and technician evidence, and connect them to durable storage.
- [ ] Add reporter endpoints to list personal issues and retrieve issue history and media.
- [ ] Add technician endpoints to list assigned work orders and support coordinator reassignment with an audit event.
- [ ] Define reopening and repeated repair rules, and prevent duplicate-link chains.
- [ ] Add due-date and overdue work-order handling.
- [ ] Add persistent notifications and delivery retries if required by the product.
- [ ] Complete coordinator analytics and filtered report export.
- [ ] Record explicit submission and assignment timestamps for reliable performance metrics.
- [ ] Provision coordinators and technicians through a controlled process; add account recovery flows.
- [ ] Move database, mail, and JWT secrets from `application.properties` into environment-specific configuration.
- [ ] Add Flyway or Liquibase migrations and stop using Hibernate schema updates in shared environments.
- [ ] Add OpenAPI descriptions, request examples, bearer authentication metadata, and documented errors.
- [ ] Add CI builds, test reporting, deployment configuration, health checks, structured logs, and monitoring.
