# Database migrations

`database/schema.sql` is the baseline for a new AquaSentinel database. Add every future production change as a new, numbered SQL file in this directory, for example `002_add_resolution_review.sql`.

Run migrations manually against a backup of the target TiDB database, record the applied filename in the deployment change, and verify the schema before deploying the matching application version. Keep `JPA_DDL_AUTO=validate` in Render so the application does not mutate the production schema during startup.
