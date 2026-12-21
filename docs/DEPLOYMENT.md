# HealthTrack database operations

## Local installation

### Active HealthTrack configuration (verified 2026-12-21)

HealthTrack uses XAMPP MariaDB at `127.0.0.1:3306`; all active runtime, migration, worker and E2E configuration points there. The isolated browser database is `healthtrack_e2e_db`. The separate `HealthTrackMariaDB` 11.4 installation on port 3307 is rollback-only and retains its original data directory and config. A requested service stop/disable was denied by Windows access control; it remains Running/Automatic pending execution from an administrator session. Do not remove its files or uninstall it.

The local service uses the official MariaDB 11.4.14 Windows x64 ZIP. Verify the vendor's signed checksum manifest with its published signing fingerprint before extracting the archive. The [technical audit](TECHNICAL-AUDIT.md#dedicated-mariadb-verification) records the verified checksum.

| Resource | Value |
| --- | --- |
| Windows service | `HealthTrackMariaDB`, manual start, Local Service |
| Binary directory | `C:\Program Files\HealthTrackMariaDB\11.4.14` |
| Instance configuration | `C:\ProgramData\HealthTrackMariaDB\instance.ini` |
| Data directory | `C:\ProgramData\HealthTrackMariaDB\data` |
| Listener | `127.0.0.1:3306` (XAMPP MariaDB; local development only) |
| Schemas | `healthtrack_db` and `healthtrack_shadow` |

For a fresh installation, use MariaDB's Windows initialization utility against a new data directory. Initialize accounts offline before opening the TCP listener. Register a distinct manual-start service with the new config file, restrict the data directory to administrators, SYSTEM and the service SID, and confirm the loopback bind. Use dedicated runtime DML and schema-scoped migration accounts. [MariaDB Windows initialization](https://mariadb.com/docs/server/server-management/install-and-upgrade-mariadb/installing-mariadb/installing-system-tables-mariadb-install-db/mariadb-install-db-exe)

HealthTrack uses the existing XAMPP MariaDB on port 3306 for local development. The preserved `HealthTrackMariaDB` service on port 3307 is rollback-only and is not required by the application.

The dedicated root account was initialized with a random password that was not retained for application use. Future changes that require server-wide privileges need a separately authorized administrator recovery or rotation procedure on the dedicated instance. The runtime and migration accounts have no server-wide privileges.

## Application and migration configuration

Set `DATABASE_URL`, `MIGRATION_DATABASE_URL` and `SHADOW_DATABASE_URL` in the ignored local `.env` using the roles shown in `.env.example`. The Prisma CLI uses the migration role. Runtime queries use the DML role. Use distinct development and shadow schemas for `migrate dev`. Production runtime processes should receive only the runtime connection. Supply the migration connection through a dedicated release job.

## Backup and restore

Use XAMPP's `mysqldump.exe` with `--protocol=tcp --host=127.0.0.1 --port=3306`, an interactive password prompt, `--single-transaction` for InnoDB tables and `--result-file` pointing to a restricted directory outside Apache's document root. Back up `healthtrack_db`. The shadow schema is disposable. Grant a dedicated backup account only the privileges required by the dump options, including view or trigger access if those objects are introduced. Restrict access to dumps as health data and encrypt off-machine copies. [MariaDB dump documentation](https://mariadb.com/docs/server/clients-and-utilities/backup-restore-and-import-clients/mariadb-dump)

Restore into a new restricted test schema on a supported MariaDB version first. Use the import client's `SOURCE` command with the dump path and explicitly select the test schema before importing. Compare migration status, row counts and representative records. Use a reviewed recovery procedure with a current verified backup before replacing a populated schema.

## Rollback

The XAMPP HealthTrack schema was empty and remains available on port 3306. For rollback, stop only the dedicated service if the fault requires it, preserve its data directory, and restore the prior environment and matching Prisma config from the intended checkpoint. The old passwordless XAMPP account is suitable only for reverting to the original empty starter configuration. If records exist in the new instance, verify a backup and restore onto a supported secured database before changing endpoints. Keep installations and data directories intact until the replacement is verified.
