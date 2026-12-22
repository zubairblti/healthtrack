# Backup and Recovery

## Current verified SQL backup

The original restricted SQL backup remains at `%TEMP%\healthtrack-phase-d-sql-20261221-134022\healthtrack_db.sql`. A durable copy is now at `C:\HealthTrackBackups\20261221-151122\healthtrack_db.sql`. Both copies are 2,183,118 bytes and have SHA-256 `7BAEE08DDF4FF73ABC97FEF9B15AFC49998E4745E35DAF8C3AE8030C791495CB`. The durable parent directory has an explicit protected DACL limited to the authorized Windows user, SYSTEM and local Administrators; its timestamped child inherits that ACL.

The dump was generated using `mariadb-dump` distributed with the checksum-verified MariaDB 11.4.14 client package, over loopback port 3306 with a consistent InnoDB snapshot, routines, events, triggers and binary-safe output. It has a completion footer, 49 table definitions (including `_prisma_migrations`), 22 insert statements and 59 foreign-key clauses.

The directory ACL allows the current Windows user, SYSTEM and local Administrators. The one-use option file held database credentials and was removed; no credentials are recorded in the dump manifest. Keep this SQL file as sensitive personal-health data and do not move it under the web root. The MariaDB dump client used `--skip-ssl` because the local XAMPP MariaDB server does not support TLS; traffic was to loopback only. Production backups require protected transport or local agent/host and encrypted storage.

The original `%TEMP%` file may be cleared by OS/user cleanup, but the verified copy in `C:\HealthTrackBackups` is outside the project/Git/web root. It remains on the same device and is not an off-device disaster-recovery copy.

This is a structurally complete SQL dump, but restoration has not been verified. The migration identity has no global `CREATE`, `CREATE USER` or `GRANT OPTION` privileges (read-only check returned false for all three). No recovery database/account has been created. The dump has not been loaded anywhere.

## SQL target safety inspection

The durable dump was inspected before any import. It contains 0 `USE`, `CREATE DATABASE`, `DROP DATABASE`, `ALTER DATABASE`, `CREATE USER`, `GRANT`, `ALTER TABLE`, `CREATE VIEW`, routine, trigger or event statements, and 0 database-qualified object references. It contains 49 unqualified `DROP TABLE IF EXISTS`, 49 `CREATE TABLE`, 22 unqualified `INSERT INTO`, 49 `LOCK TABLES` and 49 `UNLOCK TABLES` statements. The `DROP TABLE` operations are safe only when the client has explicitly selected the newly created `healthtrack_recovery_db`; never import this dump without `--database=healthtrack_recovery_db`.

## Required administrator provisioning (not executed)

The configured migration identity lacks the global privileges needed to create a schema or account. Before executing, an administrator must confirm both target names are unused. If either exists, stop and do not modify it:

```sql
SELECT SCHEMA_NAME
FROM INFORMATION_SCHEMA.SCHEMATA
WHERE SCHEMA_NAME = 'healthtrack_recovery_db';

SELECT User, Host
FROM mysql.user
WHERE User = 'healthtrack_recovery' AND Host = '127.0.0.1';
```

If both queries return no rows, these are the only provisioning statements needed. Replace the password placeholder locally with a newly generated random secret; do not send it in chat or place it in shell history:

```sql
CREATE DATABASE `healthtrack_recovery_db`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'healthtrack_recovery'@'127.0.0.1'
  IDENTIFIED BY '<OWNER_GENERATED_RANDOM_SECRET>';
GRANT SELECT, INSERT, CREATE, DROP, REFERENCES, LOCK TABLES
  ON `healthtrack_recovery_db`.*
  TO 'healthtrack_recovery'@'127.0.0.1';
```

The grant is limited to the one new schema and to the privileges observed in the dump: read-back, insert, create/drop tables, foreign-key references and table locks. It grants no global, account-management or grant privileges. Existing accounts and schemas must remain untouched.

After provisioning, the owner can import from Command Prompt. The client prompts for the new recovery password; no password is placed on the command line:

```cmd
"C:\Program Files\HealthTrackMariaDB\11.4.14\bin\mariadb.exe" --no-defaults --plugin-dir="C:\Program Files\HealthTrackMariaDB\11.4.14\lib\plugin" --skip-ssl --protocol=tcp --host=127.0.0.1 --port=3306 --user=healthtrack_recovery --password --database=healthtrack_recovery_db --binary-mode < "C:\HealthTrackBackups\20261221-151122\healthtrack_db.sql"
```

This import command was not run because the schema/account do not exist and the configured identity cannot create them. Once provisioned, the import is scoped to the explicit recovery database; do not omit the database option.

## Recovery verification status

No recovery import or post-restore check has run. Therefore restoration duration is **not measured**, and restoration warnings are **not applicable** (the import was not attempted). After import, use the recovery account for read-only checks and require: 49 tables; six successfully applied `_prisma_migrations`; 59 foreign-key references; 368 shared foods; 50 nutrients; 685 servings; the expected user count; one reconciled summary for the approved user/date; and one restored audit event for the approved ID. Query only counts/booleans in reports. Run `mariadb-check --check healthtrack_recovery_db`, `npx prisma migrate status` pointed only at the recovery URL, and representative Prisma `count`/`findMany` queries pointed only at the recovery URL. Confirm all recovery URLs name `healthtrack_recovery_db` before execution. Do not run a migration or repair command during verification.

The archive contains the `medicalreportfile` table, so any private file BLOBs present in the export would be included. The current source count was zero medical reports. Deployment secrets, OCR model configuration, TLS certificates, mail credentials, web-server configuration and monitoring are not included; this backup is not a complete system disaster-recovery package.

## Retention and off-device copy

Keep at least one encrypted, access-controlled off-device copy according to an owner-approved retention schedule, with periodic checksum checks and an isolated restore rehearsal. Protect local and remote copies as private health data. Keep enough generations to recover from silent corruption or accidental changes; choose retention and RPO/RTO with the data owner. The current file has no automated backup schedule or off-device copy, and does not alone establish complete disaster recovery.

The read-only live counts after backup were 368 shared foods, 50 nutrients, 685 servings, 0 recipes, 0 medical reports and 1 user. The backup contains the database as exported; no table was changed to create it.

## Earlier reconciliation artifact

The restricted JSON snapshot from the approved two-record reconciliation is a row-level comparison artifact, not a full SQL backup. Its recorded SHA-256 remains in the Phase C report.

## Required operating procedure

1. Use an authorized backup identity with only required read/lock/view/trigger privileges and an approved MariaDB client matching the server authentication plugins. The existing migration identity worked for the local dump; the runtime identity could not read event metadata.
2. Dump `healthtrack_db` over the approved protected connection with a consistent snapshot for InnoDB, including schema, routines/events/triggers if used. Never print credentials in command lines or logs.
3. Write to a restricted directory outside the web root. Record size, SHA-256, timestamp, server/client versions, schema and operator. Encrypt off-machine copies and verify ACLs.
4. Restore into a newly created isolated recovery schema or host, never over the active application DB. Validate migration status, foreign keys, representative account-owned rows, food counts and report-file retrieval with test credentials.
5. Record restore duration and recovery point. Approve RPO/RTO with the operator; none is currently established.
6. Keep rollback copies and old database data/configuration until the replacement and restore rehearsal are accepted.

Never use an E2E database as a backup target or restore source for production. Never run destructive restore commands against any of the four retained port-3306 schemas. Preserve historic backups until a separately authorized retention policy says otherwise.
