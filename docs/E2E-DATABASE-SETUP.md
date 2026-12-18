# Isolated Phase C E2E database

The isolated E2E database runs on the existing XAMPP MariaDB instance at `127.0.0.1:3306`. Replace password placeholders with long random passwords and keep them out of Git.

```sql
CREATE DATABASE IF NOT EXISTS `healthtrack_e2e_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'healthtrack_e2e'@'127.0.0.1' IDENTIFIED BY 'REPLACE_WITH_E2E_APP_PASSWORD';
CREATE USER IF NOT EXISTS 'healthtrack_e2e_migrate'@'127.0.0.1' IDENTIFIED BY 'REPLACE_WITH_E2E_MIGRATION_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON `healthtrack_e2e_db`.* TO 'healthtrack_e2e'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, REFERENCES, INDEX, ALTER, CREATE TEMPORARY TABLES, LOCK TABLES, CREATE VIEW, SHOW VIEW, CREATE ROUTINE, EVENT, TRIGGER ON `healthtrack_e2e_db`.* TO 'healthtrack_e2e_migrate'@'127.0.0.1';
FLUSH PRIVILEGES;
```

Then, in a local untracked environment file or PowerShell session, set:

```powershell
$env:E2E_DATABASE_URL = "mysql://healthtrack_e2e:APP_PASSWORD@127.0.0.1:3306/healthtrack_e2e_db"
$env:MIGRATION_DATABASE_URL = "mysql://healthtrack_e2e_migrate:MIGRATION_PASSWORD@127.0.0.1:3306/healthtrack_e2e_db"
$env:SHADOW_DATABASE_URL = "mysql://healthtrack_e2e_migrate:MIGRATION_PASSWORD@127.0.0.1:3306/healthtrack_e2e_shadow"
```

Create the shadow database with the same administrator account if Prisma requires it:

```sql
CREATE DATABASE IF NOT EXISTS `healthtrack_e2e_shadow` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON `healthtrack_e2e_shadow`.* TO 'healthtrack_e2e_migrate'@'127.0.0.1';
FLUSH PRIVILEGES;
```

Run migrations with `MIGRATION_DATABASE_URL` set, then restore the normal application `.env` before starting the server. Playwright must receive `E2E_DATABASE_URL`; its fixture rejects every other database name and never falls back to `DATABASE_URL`.
