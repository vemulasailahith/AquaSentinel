# TiDB migration and Render deployment

This project uses Spring Data JPA with MySQL-compatible SQL. TiDB Cloud speaks the MySQL protocol, so the application can use TiDB through the existing MySQL connector.

## 1. Create the TiDB database

Create an application database in TiDB Cloud, or use a database already assigned to the TiDB user. Keep the TiDB host, port, database name, username, password, and CA certificate details available. TiDB Cloud normally uses port `4000` and requires TLS.

The application JDBC URL has this shape:

```text
jdbc:mysql://<tidb-host>:4000/<database>?sslMode=VERIFY_IDENTITY&serverTimezone=UTC
```

Use `sslMode=VERIFY_IDENTITY` when the TiDB CA and hostname verification are configured. `sslMode=REQUIRED` is a less strict fallback for a temporary migration environment.

## 2. Apply the baseline schema

Run the checked-in schema against TiDB. If the TiDB user cannot create databases, create the database in TiDB Cloud first and remove the `CREATE DATABASE` and `USE` statements from the local copy before running it against that selected database.

PowerShell example:

```powershell
$env:MYSQL_PWD = '<tidb-password>'
mysql --protocol=TCP --ssl-mode=REQUIRED `
  -h '<tidb-host>' -P 4000 -u '<tidb-username>' `
  < database/schema.sql
Remove-Item Env:MYSQL_PWD
```

For a new environment, this creates the complete baseline, including audit timestamps on `water_issues`, media metadata, notifications, foreign keys, and indexes.

## 3. Move existing MySQL data

Back up the local database before exporting it:

```powershell
$env:MYSQL_PWD = '<local-password>'
mysqldump --protocol=TCP -h 127.0.0.1 -P 3306 -u root `
  --single-transaction --routines --triggers --set-gtid-purged=OFF `
  aquasentinelDB > aquasentinel-backup.sql
Remove-Item Env:MYSQL_PWD
```

Apply `database/schema.sql` to TiDB first. Then export only the data from the local database and import it into TiDB:

```powershell
$env:MYSQL_PWD = '<local-password>'
mysqldump --protocol=TCP -h 127.0.0.1 -P 3306 -u root `
  --no-create-info --skip-triggers --single-transaction `
  --set-gtid-purged=OFF aquasentinelDB > aquasentinel-data.sql
Remove-Item Env:MYSQL_PWD

$env:MYSQL_PWD = '<tidb-password>'
mysql --protocol=TCP --ssl-mode=REQUIRED `
  -h '<tidb-host>' -P 4000 -u '<tidb-username>' '<database>' `
  < aquasentinel-data.sql
Remove-Item Env:MYSQL_PWD
```

If the source database contains orphaned rows or duplicate feedback records, fix those records before importing. Foreign keys and the unique feedback constraint are intentionally part of the baseline schema.

## 4. Validate the migration

Run these checks against TiDB:

```sql
SELECT DATABASE();
SHOW TABLES;
SHOW COLUMNS FROM users;
SHOW COLUMNS FROM water_issues;
SELECT COUNT(*) FROM users;
SELECT COUNT(*) FROM water_issues;
```

Confirm that `water_issues` contains `created_at` and `updated_at`, and that the row counts match the local backup. Keep `JPA_DDL_AUTO=validate` in deployment so a missing migration fails during startup instead of silently changing the production schema.

## 5. Configure Render

The repository includes [`render.yaml`](../render.yaml) with two services:

- `aquasentinel-api`: Dockerized Spring Boot API.
- `aquasentinel-web`: Vite static site with SPA fallback routing.

Create the Blueprint from the Render Dashboard after pushing the repository. Supply these values when Render asks for secrets:

| Service | Variable | Value |
| --- | --- | --- |
| API | `DB_URL` | TiDB JDBC URL, including port `4000` and TLS options |
| API | `DB_USERNAME` | TiDB application username |
| API | `DB_PASSWORD` | TiDB application password |
| API | `JWT_SECRET` | Render generates this in the Blueprint; replace it only with a managed secret if desired |
| API | `FRONTEND_ORIGIN` | The deployed static site URL, such as `https://aquasentinel-web.onrender.com` |
| API | `MAIL_USERNAME` / `MAIL_PASSWORD` | SMTP account and app password used for OTP email |
| Web | `VITE_API_BASE_URL` | The public API URL ending in `/api`, such as `https://aquasentinel-api.onrender.com/api` |

`VITE_API_BASE_URL` is a build-time variable. Redeploy the static site after changing it. `FRONTEND_ORIGIN` is a runtime API variable and must match the browser origin exactly, including the scheme and without a trailing slash.

## 6. Media storage limitation

The current media service writes uploaded files to `MEDIA_DIR`. The Blueprint points this to `/tmp/aquasentinel-media`, which is ephemeral on Render. Uploaded images can disappear after a restart or deploy. Use durable object storage or a paid Render disk before relying on media evidence in production; a disk-backed service also has Render scaling and zero-downtime constraints.

## 7. Deployment order

1. Create the TiDB database and apply `database/schema.sql`.
2. Import existing data, if this is a migration.
3. Verify the TiDB schema and counts.
4. Push this repository, create the Render Blueprint, and fill the secret values.
5. Deploy the API and check `https://<api-host>/api/test`.
6. Set the frontend `VITE_API_BASE_URL`, deploy the static site, and test reporter, coordinator, and technician login.
7. Keep future schema changes as numbered SQL migrations under `database/migrations/`, run them before setting the corresponding application version live, and leave `JPA_DDL_AUTO=validate` enabled.
