# AquaSentinel testing guide

This guide covers local verification of the Spring Boot API implemented in `backend`.

## Automated verification

From `backend`, run `./mvnw test` (Windows: `.\mvnw.cmd test`). If Maven is installed, `mvn test` works as well. The test classes activate the `test` profile automatically.

The suite contains 19 tests: a context check and 18 API checks, including parameterized cases. Tests use an in-memory H2 database in MySQL compatibility mode, Hibernate-created tables, test JWT configuration, and a mocked email service. No MySQL server or SMTP connection is needed, and test data is separate from the application's configured MySQL database.

`WorkflowApiTests` exercises real controllers, security filters, services, repositories, and committed database transactions through MockMvc. It verifies registration/OTP/login, role and ownership boundaries, issue submission, coordinator triage and assignment, technician queues and transitions, resolution, feedback, history, search, and performance reporting. Negative cases cover malformed/expired JWTs, invalid input, missing records, duplicate assignments and feedback, invalid duplicate links, and rejected operations leaving stored data unchanged. The tests capture generated OTPs through the mocked email service rather than exposing them in API responses.

H2 does not validate the MySQL schema script or every MySQL-specific constraint. Run the manual steps below against a dedicated local MySQL database to verify the actual database and SMTP delivery.

## 1. Start the prerequisites

Install Java 17 or later, MySQL, and Maven. Create the database with the schema script:

```bash
mysql -u root -p < database/schema.sql
```

Update `backend/src/main/resources/application.properties` with the local database connection, mail settings, and JWT configuration.

For databases created with the earlier schema, widen the OTP column before testing registration (the stored BCrypt hash is 60 characters):

```sql
ALTER TABLE email_verifications MODIFY COLUMN otp VARCHAR(60) NOT NULL;
```

The `CREATE TABLE IF NOT EXISTS` statements in `schema.sql` do not upgrade an existing table.

Start the backend from the `backend` directory:

```bash
./mvnw spring-boot:run
```

On Windows, use:

```powershell
.\mvnw.cmd spring-boot:run
```

The API listens on `http://localhost:8085`.

## 2. Open Swagger UI

Springdoc exposes the generated documentation at:

- Swagger UI: `http://localhost:8085/swagger-ui/index.html`
- OpenAPI JSON: `http://localhost:8085/v3/api-docs`

The API uses bearer JWT authentication. Use the login endpoint to obtain a token, then send it as `Authorization: Bearer <token>` when testing protected endpoints.

Swagger UI and its OpenAPI document can be opened before logging in.

## 3. Create test users

Registration creates a reporter account after OTP verification:

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Reporter One",
  "email": "reporter@example.com",
  "password": "ReporterPass123"
}
```

Verify the OTP sent by the configured email service:

```http
POST /api/auth/verify-otp
Content-Type: application/json

{
  "email": "reporter@example.com",
  "otp": "123456"
}
```

Repeat registration and verification for coordinator and technician accounts. Public registration creates `REPORTER` accounts, so promote the two test accounts in MySQL:

```sql
UPDATE users SET role = 'COORDINATOR'
WHERE email = 'coordinator@example.com';

UPDATE users SET role = 'TECHNICIAN'
WHERE email = 'technician@example.com';
```

Log in as each user and save the returned token:

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "reporter@example.com",
  "password": "ReporterPass123"
}
```

## 4. Endpoint checks

Use the relevant role token for each request.

| Endpoint | Role | Successful status | Main failure statuses |
| --- | --- | --- | --- |
| `POST /api/issues` | Reporter | `201` | `400` |
| `GET /api/issues/mine?page=0&size=20` | Reporter | `200` | `400`, `403` |
| `GET /api/issues/{id}` | Owner, coordinator, or assigned technician | `200` | `403`, `404` |
| `GET /api/issues/{id}/history?page=0&size=20` | Owner, coordinator, or assigned technician | `200` | `400`, `403`, `404` |
| `GET /api/issues?status=OPEN&area=&page=0&size=20` | Coordinator | `200` | `403` |
| `PATCH /api/issues/{id}/triage` | Coordinator | `200` | `400`, `403`, `409` |
| `POST /api/issues/{id}/assignments` | Coordinator | `201` | `400`, `403`, `409` |
| `GET /api/work-orders/mine?page=0&size=20` | Technician | `200` | `400`, `403` |
| `GET /api/work-orders/{id}` | Coordinator or assigned technician | `200` | `403`, `404` |
| `PATCH /api/work-orders/{id}/status` | Assigned technician | `200` | `400`, `403`, `409` |
| `POST /api/work-orders/{id}/resolution` | Assigned technician | `201` | `403`, `409`, `422` |
| `POST /api/issues/{id}/feedback` | Reporting user | `201` | `400`, `403`, `409` |
| `GET /api/reports/service-performance` | Coordinator | `200` | `403` |

Protected endpoints return `401` for missing, malformed, or expired JWTs. Error responses use `application/problem+json` with `type`, `title`, `status`, and `detail`. Field validation errors also include an `errors` object keyed by field name. Pagination accepts `page >= 0` and `size` from 1 to 100. Personal queues only return records owned by or assigned to the authenticated user.

### Create an issue

The reporter must send an address or a complete latitude/longitude pair:

```http
POST /api/issues
Authorization: Bearer REPORTER_TOKEN
Content-Type: application/json

{
  "category": "PIPE_LEAK",
  "description": "Water is leaking from the roadside pipe.",
  "latitude": 17.3850,
  "longitude": 78.4867,
  "address": "Roadside pipe near Central Park",
  "observedAt": "2026-12-18T10:30:00"
}
```

Verify that the response is `201`, the issue starts in `OPEN`, and an `ISSUE_EVENT` row is created.

### Search and triage

The coordinator can search by status and address text:

```http
GET /api/issues?status=OPEN&area=Central&page=0&size=20
Authorization: Bearer COORDINATOR_TOKEN
```

Set priority:

```http
PATCH /api/issues/1/triage
Authorization: Bearer COORDINATOR_TOKEN
Content-Type: application/json

{
  "priority": "HIGH"
}
```

Link a duplicate report with either `duplicateIssueId` or `duplicateOfIssueId`:

```json
{
  "duplicateIssueId": 2
}
```

Self-links, links to another duplicate issue, and attempts to turn a canonical issue with linked reports into a duplicate return `409`. Issues with work orders cannot be marked as duplicates. Resolved issues cannot be triaged.

### Assign and update a work order

```http
POST /api/issues/1/assignments
Authorization: Bearer COORDINATOR_TOKEN
Content-Type: application/json

{
  "technicianId": 3,
  "dueAt": "2026-12-20T18:00:00"
}
```

The assigned technician can progress the work order through `ACCEPTED`, `INSPECTING`, and `IN_PROGRESS`:

```http
PATCH /api/work-orders/1/status
Authorization: Bearer TECHNICIAN_TOKEN
Content-Type: application/json

{
  "status": "ACCEPTED",
  "note": "Job accepted and scheduled for inspection."
}
```

An unassigned technician or an invalid status transition returns `403` or `409` respectively.

### Submit a resolution

The work order must be accepted or in progress. Repair notes and evidence are required:

```http
POST /api/work-orders/1/resolution
Authorization: Bearer TECHNICIAN_TOKEN
Content-Type: application/json

{
  "repairNotes": "Replaced the damaged connector and tested the line.",
  "resolvedAt": "2026-12-18T15:45:00",
  "evidenceUrl": "https://files.example.com/repairs/1-after.jpg"
}
```

Verify that the work order and issue become `RESOLVED`, a resolution row is created, and an issue event is recorded. Missing completion data returns `422`.

### Submit feedback

Only the original reporter can rate their resolved issue, and only once:

```http
POST /api/issues/1/feedback
Authorization: Bearer REPORTER_TOKEN
Content-Type: application/json

{
  "rating": 5,
  "comment": "The repair was completed quickly."
}
```

Submitting feedback before resolution, as another user, or a second time returns `409` or `403`.

### View service performance

```http
GET /api/reports/service-performance
Authorization: Bearer COORDINATOR_TOKEN
```

The response includes total issues, resolved issues, resolution rate, average response hours, and average closure hours.

## 5. Authorization checks

Verify these negative cases:

1. A reporter receives `403` for coordinator endpoints.
2. A coordinator receives `403` for technician endpoints.
3. A technician receives `403` when updating another technician's work order.
4. A request without a bearer token cannot access protected endpoints.
5. An expired or malformed JWT cannot access protected endpoints.

## 6. Build validation

Run the project checks after code changes:

```bash
./mvnw test
```

The automated suite covers the primary API workflow and its main failure cases. Manual MySQL/SMTP checks, frontend integration, concurrent-update handling, file uploads, and the remaining release work in `pending tasks.md` still require verification.
