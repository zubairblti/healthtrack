# Database and Project Cleanup Plan

This is an inventory and proposed sequence only. No cleanup was performed.

## Retained local state

- XAMPP MariaDB port 3306 has four HealthTrack schemas that must remain intact until separately inventoried and authorized for eventual cleanup.
- `healthtrack_db` contains application state, including the accepted 368-food catalog and previously reconciled nutrition summary and registration audit record.
- `healthtrack_e2e_db` is the only allowed Playwright/integration mutation target. Keep it separate from the main database.
- `healthtrack_shadow` is a migration-development schema; verify its current dependencies before any future cleanup.
- `HealthTrackMariaDB` port 3307 remains Running/Automatic. Preserve its data directory, configuration and backups. Current process lacked an elevated token; no service or directory changes were made.
- Historic SQL dumps, physical backup directories and the reconciliation JSON snapshot remain rollback/evidence material. Do not delete based solely on this plan.

## Future authorized cleanup sequence

1. Inventory exact schemas, services, process/config references, owners and checksums using an authorized administrator session.
2. Verify a current compatible SQL backup and isolated restore. Confirm business records and the 368-food catalog.
3. Confirm no app, worker, test, migration or unrelated project depends on the target service or schema.
4. Obtain explicit scope for each service/schema/file. Stop/disable only the authorized service, then verify port 3306 application behavior and unrelated XAMPP databases.
5. Retain rollback copies for the approved period. Remove a schema or backup only in a separately approved change after evidence review.

Do not uninstall MariaDB, delete the four schemas, remove backups, modify unrelated XAMPP projects or install scheduled tasks as part of Phase D.
