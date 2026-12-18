# AquaSentinel Frontend — Backend Contracts Needed for Confirmation

All confirmed REST endpoints are configured in `src/config/apiConfig.js`.
The following items use configurable placeholders in `apiConfig.js` and should be confirmed with the Spring Boot backend before switching `VITE_API_MODE=api`:

## 1. Authentication, OTP & Password Reset
- **Confirmed:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Needs confirmation:**
  - Exact JWT response keys from `/api/auth/login` (`token` vs `accessToken`, nested `user` object vs flat fields, `ROLE_` prefix vs plain enum).
  - Whether `POST /api/auth/register` allows public role selection (`REPORTER`, `COORDINATOR`, `TECHNICIAN`) or restricts public signup to `REPORTER`. (Controlled by `VITE_ALLOW_PUBLIC_ROLE_SELECTION`.)
  - Placeholder endpoints for OTP & reset (`ENDPOINTS.AUTH.VERIFY_OTP`, `RESEND_OTP`, `FORGOT_PASSWORD`) and exact JSON payloads (`{ email, otp }`).

## 2. Image Upload & Media URLs
- **Needs confirmation:**
  - Whether `POST /api/issues` and `POST /api/work-orders/{id}/resolution` accept `multipart/form-data` with parts `issue` / `resolution` (JSON) + `file` (image), or whether a separate upload endpoint (`POST /api/uploads`) returns a `fileUrl`.
  - Whether stored image paths returned by `ISSUE_MEDIA.file_url` / `RESOLUTION.evidence_url` are absolute URLs or relative paths needing `API_BASE_URL` prepended.

## 3. Coordinator Triage, Duplicate Linking & Technicians
- **Confirmed:** `PATCH /api/issues/{id}/triage`, `POST /api/issues/{id}/assignments`
- **Needs confirmation:**
  - Exact JSON body for `PATCH /api/issues/{id}/triage` (e.g., `{ priority, duplicateOfIssueId, note }`).
  - Exact JSON body for `POST /api/issues/{id}/assignments` (e.g., `{ technicianId, dueAt, note }`).
  - Endpoint for fetching available technicians & current workload (`ENDPOINTS.USERS.TECHNICIANS`, currently placeholder `/api/users?role=TECHNICIAN`).

## 4. Reopening Issues
- **Needs confirmation:**
  - Endpoint & method to reopen a resolved issue (`ENDPOINTS.ISSUES.REOPEN`, currently placeholder `POST /api/issues/{id}/reopen` with `{ reason }`).
  - Which roles (`REPORTER`, `COORDINATOR`) are authorized to reopen and how reopened jobs map to the 1:1 `WORK_ORDER` / `RESOLUTION` schema.

## 5. Notifications
- **Needs confirmation:**
  - Endpoints for listing user notifications and marking read (`ENDPOINTS.NOTIFICATIONS.BASE`, `MARK_READ`).
  - Until implemented on the backend, `src/services/notificationService.js` gracefully falls back to modular placeholder notifications only when receiving `404`/`501` or running in `mock` mode.

## 6. Pagination & Analytics Response Shape
- **Confirmed:** `GET /api/issues`, `GET /api/reports/service-performance`
- **Needs confirmation:**
  - Spring `Pageable` query parameter names (`page`, `size`, `search`, `status`, `category`, `priority`, `area`) and response envelope (`content`, `totalElements`, `totalPages`).
  - Exact JSON structure returned by `GET /api/reports/service-performance` (expected keys: `summary`, `byCategory`, `byStatus`, `weeklyTrends`, `responseTimeByPriority`, `closureRateTrend`).
