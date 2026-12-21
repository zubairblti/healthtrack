# Database and Project Cleanup Plan

This is an inventory and proposed sequence only. No cleanup was performed.

## Generated files and project artifacts

| Item | Current status | Dependency / safe recreation | Recommendation |
|---|---|---|---|
| `.next/` | Present, generated production build | Recreated with `npm run build`; needed by `npm start` until next build | Safe generated-artifact candidate after stopping the local server; not deleted. |
| `test-results/` | Present, generated synthetic browser screenshots/results | Recreated with the isolated Playwright suite | Safe generated-artifact candidate after retaining any evidence desired by owner; not deleted. |
| `playwright-report/` | Absent | Recreated by Playwright HTML reporter if enabled | No item to remove. |
| `coverage/` | Absent | Recreated by a coverage run | No item to remove. |
| `node_modules/` | Present, installed dependencies | Recreated with `npm ci` from `package-lock.json` | Regenerable but large; preserve for routine development. |
| `private/ocr/eng.traineddata.gz` | Present | Local OCR language model required for offline OCR; restore from approved checksum-verified source if lost | Valuable dependency; preserve. |
| `data/usda/` | Present | Source input for catalog import; requires source provenance/checksum | Preserve. |
| `prisma/migrations/` | Present | Source of schema history and deployment | Essential; preserve. |
| Phase D SQL backups (`%TEMP%` original and `C:\HealthTrackBackups\20261221-151122` durable local copy) | Both verified against the expected checksum | Recovery artifact; not reproducible without credentials and database state | Preserve both and protect; do not cleanup. Copy to approved encrypted off-device storage. |

No extra temporary script or obsolete database configuration was identified for deletion. The old port-3307 service/data/config and all legacy backups are explicitly preserved.

## Retained local state

- XAMPP MariaDB port 3306 has four HealthTrack schemas that must remain intact until separately inventoried and authorized for eventual cleanup.
- `healthtrack_db` contains application state, including the accepted 368-food catalog and previously reconciled nutrition summary and registration audit record.
- `healthtrack_e2e_db` is the only allowed Playwright/integration mutation target. Keep it separate from the main database.
- `healthtrack_shadow` is a migration-development schema; verify its current dependencies before any future cleanup.
- `healthtrack_e2e_shadow` is the Prisma migration shadow schema when `.env` is temporarily pointed at the E2E migration user. It may be absent if the E2E migration workflow has not provisioned it; only the E2E migration role should access it.
- `healthtrack_recovery_db` does not currently exist. It is the proposed isolated restore target, blocked until an administrator creates only this new schema and its dedicated recovery identity. If created, preserve it for inspection and do not remove it until the user explicitly approves removal.
- `HealthTrackMariaDB` port 3307 remains Running/Automatic. Preserve its data directory, configuration and backups. Current process lacked an elevated token; no service or directory changes were made.
- Historic SQL dumps, physical backup directories and the reconciliation JSON snapshot remain rollback/evidence material. Do not delete based solely on this plan.

## Future authorized cleanup sequence

1. Inventory exact schemas, services, process/config references, owners and checksums using an authorized administrator session.
2. Verify a current compatible SQL backup and isolated restore. Confirm business records and the 368-food catalog.
3. Confirm no app, worker, test, migration or unrelated project depends on the target service or schema.
4. Obtain explicit scope for each service/schema/file. Stop/disable only the authorized service, then verify port 3306 application behavior and unrelated XAMPP databases.
5. Retain rollback copies for the approved period. Remove a schema or backup only in a separately approved change after evidence review.

## Schema dependency and recreation notes

- **`healthtrack_db`**: permanent application database. Never delete/reset it. It contains the accepted 368-food catalog and account data.
- **`healthtrack_shadow`**: disposable Prisma development shadow. `SHADOW_DATABASE_URL` in `.env` and `prisma.config.ts` use it for `prisma migrate dev` schema-diff work. If separately authorized for recreation, create an empty schema with matching charset/collation, grant only the migration identity schema-scoped DDL rights, and set `SHADOW_DATABASE_URL`; Prisma can recreate its contents during migration development. It is not a backup target.
- **`healthtrack_e2e_db`**: dedicated Playwright/runtime test database. `playwright.config.ts` refuses any other name/user/host/port; test fixtures create and remove synthetic users and catalog rows. To recreate after explicit approval, follow [E2E-DATABASE-SETUP.md](E2E-DATABASE-SETUP.md), provision the E2E app and migration identities, create the schema, apply the repository migrations with E2E-only `MIGRATION_DATABASE_URL` and `SHADOW_DATABASE_URL`, then run the E2E suite. Never point it at `healthtrack_db`.
- **`healthtrack_e2e_shadow`**: disposable migration shadow only for E2E schema preparation. It is set through temporary `SHADOW_DATABASE_URL` in [E2E-DATABASE-SETUP.md](E2E-DATABASE-SETUP.md), not used by normal Playwright runtime. Recreate it as an empty schema and grant schema-scoped migration access to the E2E migration identity. Never use it for recovery rehearsal or real records.
- **`healthtrack_recovery_db`**: not created yet. If the owner runs the preflight and narrowly scoped CREATE/CREATE USER/GRANT statements in [BACKUP-AND-RECOVERY.md](BACKUP-AND-RECOVERY.md), import only with `--database=healthtrack_recovery_db`. Retain the recovery database until the user explicitly authorizes removal.

Any database recreation requires explicit authorization and a pre-change inventory. Preserve all current schemas until a separately reviewed cleanup decision.

Do not uninstall MariaDB, delete the four schemas, remove backups, modify unrelated XAMPP projects or install scheduled tasks as part of Phase D.
