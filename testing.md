# AquaSentinel testing guide

This guide covers local verification of the Spring Boot API implemented in `backend`.

## 1. Start the prerequisites

Install Java 17 or later, MySQL, and Maven. Create the database with the schema script:

```bash
mysql -u root -p < database/schema.sql
```

Update `backend/src/main/resources/application.properties` with the local database connection, mail settings, and JWT configuration. Start the backend from the `backend` directory:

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
| `GET /api/issues?status=OPEN&area=&page=0&size=20` | Coordinator | `200` | `403` |
| `PATCH /api/issues/{id}/triage` | Coordinator | `200` | `400`, `403`, `409` |
| `POST /api/issues/{id}/assignments` | Coordinator | `201` | `400`, `403`, `409` |
| `PATCH /api/work-orders/{id}/status` | Assigned technician | `200` | `400`, `403`, `409` |
| `POST /api/work-orders/{id}/resolution` | Assigned technician | `201` | `403`, `409`, `422` |
| `POST /api/issues/{id}/feedback` | Reporting user | `201` | `400`, `403`, `409` |
| `GET /api/reports/service-performance` | Coordinator | `200` | `403` |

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

Self-links and links to another duplicate issue return `409`.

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

The repository currently has only the generated Spring context test. Add endpoint tests before treating the API as production-ready.
