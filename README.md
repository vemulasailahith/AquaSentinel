# AquaSentinel

Report water loss, coordinate repairs, and follow every issue through resolution and feedback. The React/Vite frontend is integrated with a Spring Boot REST API and persistent database storage.

**Specification status:** the tested workflow below is a subset of the original project requirements. The complete mandatory baseline is **not finished**. [SPECIFICATION_AUDIT.md](SPECIFICATION_AUDIT.md) maps all five PDF pages to code, missing features, technical mismatches, and acceptance evidence; [pending tasks.md](pending%20tasks.md) tracks the corrected mandatory scope.

## Working features

- Registration with email OTP verification, JWT login, session expiry, and role-based workspaces.
- Reporter: report an issue with an address or coordinates, follow status/history and linked duplicate repair progress, view completion evidence, and leave feedback once.
- Coordinator: filter reports, set priority, link duplicates, select technicians, assign due dates, and view service performance.
- Technician: view assigned work, accept jobs, record inspection/progress, and resolve repairs with notes and an evidence URL.
- Paginated queues, dashboard totals, responsive screens, validation, ownership checks, and meaningful errors.

## Local demo

Requires Java 17+, Maven, and Node.js 20.19+ or 22.12+. From `backend`:

```powershell
mvn spring-boot:run "-Dspring-boot.run.profiles=demo" "-Dspring-boot.run.arguments=--server.port=18085"
```

The opt-in demo binds to localhost and stores data in `backend/.local/` using a persistent H2 database. It writes registration OTPs to the backend console instead of sending email. Normal mode disables demo accounts and OTP logging.

| Role | Email | Password |
| --- | --- | --- |
| Reporter | `reporter@demo.aquasentinel.local` | `AquaDemo123!` |
| Coordinator | `coordinator@demo.aquasentinel.local` | `AquaDemo123!` |
| Technician | `technician@demo.aquasentinel.local` | `AquaDemo123!` |
| Coordinator | `lahith@coordinator.com`, `mario@coordinator.com`, `yesubabu@coordinator.com`, `bhanu@coordinator.com` | `coordinator` |

To seed those four accounts into the configured main MySQL database, run this once from `backend`:

```powershell
mvn spring-boot:run "-Dspring-boot.run.profiles=seed-coordinators" "-Dspring-boot.run.arguments=--server.port=0"
```

This profile uses the main datasource settings and adds only missing accounts. Stop the process with `Ctrl+C` after `Coordinator account seeding completed.` appears. The normal application profile does not create these accounts automatically.

From `frontend`, in another terminal:

```powershell
npm ci
$env:API_TARGET = 'http://127.0.0.1:18085'
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Sign out to switch roles. Public registration always creates a reporter. Use demo mode only on your local machine.

## MySQL and email

Create the database using `database/schema.sql`. Configure `backend/src/main/resources/application.properties` or Spring environment overrides: `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`, `APP_JWT_SECRET`, and `APP_JWT_EXPIRATION`. The JWT secret must be a Base64-encoded HMAC key of at least 256 bits.

Run `mvn spring-boot:run` from `backend`. The default API port is 8085. Run `npm ci` and `npm run dev` from `frontend`; omit `API_TARGET` to use port 8085. Vite forwards same-origin `/api` requests to Spring. New accounts verify OTPs from their configured mailbox. Privileged roles require controlled provisioning; see [testing.md](testing.md).

For existing databases, review `database/upgrade-validation.sql` before applying it to the selected database. A fresh schema script does not upgrade existing tables automatically.

## Build and verify

```powershell
# From backend: isolated in-memory database, no SMTP required.
mvn test

# From frontend:
npm run build
npx playwright install chromium
$env:API_TARGET = 'http://127.0.0.1:18085'
npm run test:e2e
```

The browser tests use the separately running demo backend and serve compiled assets inside Playwright; no frontend server is started. The registration test reads its OTP from `backend/target/demo-server.log`. Redirect the demo backend output there or set `DEMO_LOG` to its log file. See [testing.md](testing.md) for complete commands.

Validation completed: 34 backend tests on H2, the same 34 tests against a separate MySQL database created from the SQL script, four browser tests, and a successful production build. Browser tests cover the three-role repair workflow, persisted feedback after reload, registration/OTP, invalid login, session expiry, and mobile layout.

For deployment, host `frontend/dist` with `/api` forwarded to Spring on the same origin. `npm run preview` is a local build preview, not production hosting.

## Documentation and remaining specification work

See [ARCHITECTURE.md](ARCHITECTURE.md), [Workflow.md](Workflow.md), [testing.md](testing.md), and [pending tasks.md](pending%20tasks.md).

Required work still includes photo/evidence uploads, status and high-priority response alerts, reopening/history preservation, audit timestamps, report export, maps/charts and median/recurring-location analytics, required-stack alignment, configuration without real secrets in source, and the remaining acceptance/delivery evidence. Repair evidence currently uses a URL rather than an uploaded file. These are not all optional enhancements; see the audit for precise classifications. Existing tests cover the implemented subset and do not establish full specification compliance.
