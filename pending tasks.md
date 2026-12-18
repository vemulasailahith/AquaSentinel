# AquaSentinel specification checklist

The original five-page project specification defines the baseline. See [SPECIFICATION_AUDIT.md](SPECIFICATION_AUDIT.md) for page/section references, code evidence, ambiguities, and test limitations. The application has a working tested subset; **the full mandatory baseline is incomplete**. Items formerly grouped as "additional release work" are reclassified below where the PDF explicitly requires them.

## Implemented and tested subset

- [x] Core entities, repositories, service layer, REST endpoints, DTOs, and transaction boundaries for reporting, triage, assignment, progress, resolution, and feedback.
- [x] JWT login, OTP registration, role-specific workspaces, and role/ownership/assignment checks for current endpoints.
- [x] React forms integrated with Axios and the Spring API for the current workflow.
- [x] Personal issue lists/history, assigned work queues, coordinator status/address search, and pagination.
- [x] Controlled category/priority inputs, location/field/date validation, API error responses, and the current transition matrix.
- [x] Duplicate linking preserves the original report; canonical status is visible to its reporter.
- [x] Completion notes, stored completion timestamp, evidence URL, and original-reporter feedback, including retrieval after reload.
- [x] Basic dashboard counts and mean response/closure times; due dates are validated when supplied and overdue work is counted.
- [x] Existing evidence: 34 backend tests on H2 and 34 on a separate SQL-created MySQL database.
- [x] Existing evidence: four browser tests against the compiled React app and persistent H2 demo, plus a successful frontend build.
- [x] Local Git commits show development progress; README, testing guide, ER diagram, and logical architecture exist.

These checks do not close missing functionality, prove browser-to-MySQL integration, establish full accessibility, or establish specification compliance. The frontend dev server remains stopped.

## Mandatory technical and security alignment

- [ ] Resolve Spring Boot 4.2.0 vs required Spring Boot 3.x; align compatible dependencies/tests or record an explicit accepted deviation (PDF p. 2 E).
- [ ] Add React Router with role-protected routes/deep links (p. 2 E; p. 3 I).
- [ ] Use Bootstrap or Material UI and Recharts or Chart.js, or record explicitly accepted technology deviations (p. 2 E).
- [ ] Externalize real database/mail/JWT secrets from tracked configuration; arrange rotation for exposed credentials and handle historical Git exposure (p. 2 E; p. 4 J).
- [ ] Align JPA/SQL field lengths, precision, nullability, and decimal coordinates (p. 2 E/F; p. 4 K).
- [ ] Add created/updated auditing and explicit report-submission/assignment timestamps where used in metrics (p. 2 D/E).
- [ ] Add structured application/security/request logs without exposing credentials or OTPs outside the documented demo adapter (p. 2 E).

## Mandatory functionality and screens to complete

- [ ] Implement safe report-photo uploads, stored media references, and authorized retrieval; add report-form upload support (p. 1 C; p. 3 H; p. 5 demonstrations).
- [ ] Implement resolution evidence upload/storage with file-size/type/content checks and required completion evidence; retain the optional after-photo distinction (p. 1 C; p. 3 H; p. 4 J).
- [ ] Add optional reporter-estimated severity as a separate value from coordinator-controlled priority (p. 1 C).
- [ ] Add the map/location selector and baseline map/analytics screen; preserve manual address fallback (p. 3 H).
- [ ] Record coordinator report validation/review so reported and verified events can be distinguished (p. 1 B/C).
- [ ] Align target-date enforcement; the current assignment due date is optional (p. 1 C).
- [ ] Resolve and test the named field-stage sequence; current code permits inspection/progress shortcuts not explicitly defined in the PDF (p. 1 C).
- [ ] Implement reopening with a reason, preserved original history/resolution, and incremented reopen counter; define repeat-attempt and feedback eligibility rules (p. 1 mandatory rules).
- [ ] Implement recipient-scoped reporter status notifications or in-app alerts, including canonical progress for duplicate reporters (p. 1 C; p. 2 D).
- [ ] Define target response time and add high-priority overdue-response alerts for coordinators (p. 1 C). A repair due-date count is insufficient.
- [ ] Add baseline analytics: counts by relevant date/status/category, median response time, defined closure rate, recurring locations, and response-time charts (p. 1 B/C; p. 3 H).
- [ ] Add server-side report filters and export with matching UI controls (p. 2 D).
- [ ] Complete search/filter coverage for role-specific lists where applicable; reporter/technician queues currently only paginate (p. 2 D).

## Mandatory acceptance evidence and delivery

- [ ] Define response/closure start/end events, eligible lifecycle states, canonical-vs-duplicate counts, recurring-location rules, and metric limitations (p. 1 B; p. 4 J; p. 5 L).
- [ ] Add concurrency control and simultaneous-request tests for assignment, duplicate links, progress, and resolution (p. 4 J).
- [ ] Run the full React -> Axios -> Spring -> repository -> MySQL workflow; browser tests have used H2, while MySQL was tested through API tests separately (p. 4 J).
- [ ] Add tests for upload limits/security, alerts, reopening/history preservation, export/date/category filters, median/recurring-location metrics, and known-record totals (p. 4 J).
- [ ] Verify keyboard navigation, focus handling, screen-reader labels, and contrast; the mobile overflow test alone is not a full accessibility audit (p. 2 E).
- [ ] Complete OpenAPI security metadata/examples and a Postman collection containing success, validation, authorization, conflict, and semantic-error cases (p. 2 E; p. 5 L).
- [ ] Add representative report/work-order/media seed data for all five demonstration scenarios; current demo seeds role accounts only (p. 5 L).
- [ ] Package test execution evidence and screenshots for all main workflows and all three dashboards (p. 5 L).
- [ ] Document and verify branch/PR workflow and the GitHub repository deliverable; local commits alone do not prove these (p. 2 E; p. 5 L).
- [ ] Complete the final demo script and SDG activity report with definitions/limitations; do not claim litres saved without measured flow or an explicit estimation method (p. 1 B; p. 2 mandatory rule; p. 5 L).
- [ ] Provide complete deployment instructions; verify a hosted demonstration environment if one is supplied (p. 5 L).

## Genuine optional enhancements and engineering follow-up

- [ ] Advanced geospatial clustering or additional area-based grouping beyond the baseline map/analytics requirements (p. 2 D).
- [ ] Rule-based priority scoring using category, age, and affected facilities (p. 2 D).
- [ ] Reverse-geocoding integration with manual address fallback (p. 2 D).
- [ ] Scheduled SLA reminders (p. 2 D); baseline status/high-priority response alerts remain mandatory.
- [ ] Controlled coordinator reassignment with an audit event; discussed architecturally but its exact workflow is not prescribed.
- [ ] Operational account recovery/provisioning UI beyond the controlled local process.
- [ ] Flyway/Liquibase migrations, CI, monitoring, notification retries, and operational hardening. Environment configuration, structured logs, and the specified acceptance tests remain baseline requirements.
- [ ] Apply and verify any database upgrades against the intended deployment database through a controlled release; the fresh-schema test is separate evidence.

Unsettled product wording is documented under "Interpretation boundaries" in the audit. Do not make the issue API anonymous, enforce an invented SLA duration, add unrelated inventory/organization features, or claim completion of untested requirements by inference.
