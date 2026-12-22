# HealthTrack local database operations

## Verified state — 2026-12-21

| Component | Current role/state |
|---|---|
| XAMPP MariaDB 10.4.32, `127.0.0.1:3306` | Active local development/application instance; not a production version. |
| `healthtrack_db` | Permanent application schema. Current read-only counts: 368 shared foods, 50 nutrients, 685 servings, 0 recipes, 0 medical reports, 1 user. |
| `healthtrack_shadow` | Prisma development shadow configured by `SHADOW_DATABASE_URL`. Disposable only after explicit inventory/approval. |
| `healthtrack_e2e_db` | Isolated synthetic Playwright/integration mutation target. Playwright refuses other DB names/ports/users. |
| `healthtrack_e2e_shadow` | Disposable shadow used only when the E2E migration setup points Prisma migration config at the E2E migration identity. |
| `HealthTrackMariaDB` on 3307 | Legacy service remains Running/Automatic per the last authorized observation. Preserve its binary, data, config and backups; no service operation is authorized by this document. |

The earlier approved summary/audit reconciliation is recorded in the Phase C report. Phase D made no write to `healthtrack_db`. No schema has been reset or deleted. The migration identity can see `healthtrack_db` and `healthtrack_shadow`; use the separate E2E account for the isolated test schemas.

## Connection configuration

Use ignored `.env` settings from `.env.example`. `DATABASE_URL` is the server-only runtime identity. `MIGRATION_DATABASE_URL` is used by Prisma CLI and controlled migration/import operations. `SHADOW_DATABASE_URL` must name a different development shadow schema. Do not point migration, worker or browser tests at a production schema unintentionally.

Adapter-backed application, reminder and data import clients enable MariaDB Connector/Node.js TLS when `DATABASE_SSL=true`. The default is false for local XAMPP because its server endpoint does not provide TLS. Production must use a trusted server certificate and strict verification. Prisma CLI connections use their URL TLS options independently; configure strict TLS on `MIGRATION_DATABASE_URL` and verify with the actual deployment certificate before release.

## Backups and recovery

The latest restricted SQL dump and checksum are documented in [BACKUP-AND-RECOVERY.md](BACKUP-AND-RECOVERY.md). It has not been restored because no separately authorized recovery schema is provisioned. Do not restore into `healthtrack_shadow`, `healthtrack_e2e_db`, `healthtrack_e2e_shadow` or `healthtrack_db` without a specific reviewed authorization and target inventory.

Use an approved MariaDB client and backup identity. Write to a restricted location outside the web root, encrypt off-host copies and record checksum/versions. Rehearse restores only in a newly authorized isolated recovery environment. Never infer recovery readiness from a successful dump alone.

## Migrations and disposable schema recreation

`prisma.config.ts` uses `MIGRATION_DATABASE_URL` plus `SHADOW_DATABASE_URL`. `prisma migrate dev` may recreate shadow contents; `prisma migrate status` and `prisma migrate deploy` do not use the shadow in the same way. Run migration tests only against explicitly isolated development schemas.

For recreation after separately approved cleanup:

1. Create an empty schema with `utf8mb4` and the project’s collation under a server administrator.
2. Grant the migration identity privileges only on that schema.
3. Point the appropriate ignored environment URL at it and verify the host/port/name before running migrations.
4. For E2E, follow [E2E-DATABASE-SETUP.md](E2E-DATABASE-SETUP.md), use the E2E migration identity and leave Playwright runtime pointed only at `healthtrack_e2e_db`.

Never use `healthtrack_db` as a Prisma shadow or E2E target. Preserve `prisma/migrations` and the lockfile.

## Legacy rollback and cleanup

The old port-3307 instance is preserved for rollback. Do not stop, disable, uninstall, delete its data or alter unrelated XAMPP projects until authorized live comparison, verified SQL restore and port-3306-only checks are complete. The old instance’s original configuration/data path and historical backups remain valuable.

Keep all existing schemas and the legacy port-3307 service intact unless a separately authorized cleanup decision is made. This document authorizes no cleanup, service action, scheduler, commit or deployment.
