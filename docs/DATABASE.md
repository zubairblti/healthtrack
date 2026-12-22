# HealthTrack database

## Current local instance (2026-12-21)

The application runtime, Prisma migration connection, shadow schema, reminder worker, and isolated Playwright database use XAMPP MariaDB at `127.0.0.1:3306`. Read-only Phase D counts for `healthtrack_db` are 368 shared foods, 50 nutrients, 685 servings, 0 recipes, 0 medical reports, and 1 user. The recipe and report flows are implemented, but no recipe/report rows were present at this check. No Phase D database writes targeted this schema. Four port-3306 HealthTrack schemas were preserved. The old `HealthTrackMariaDB` service on port 3307, its data/configuration and backups remain preserved; do not stop/disable it until authorized live comparison and rollback verification are possible.

Prisma 7 uses the MariaDB adapter for the application and the MySQL connector for schema/migration operations. The server-side client in `src/lib/db.ts` uses the runtime URL. Adapter-backed connections support opt-in TLS with `DATABASE_SSL=true`; Prisma CLI migration TLS is configured independently through the migration URL. The CLI uses the migration URL with a separate shadow schema for development. [Local database operations](DEPLOYMENT.md) and [backup/recovery status](BACKUP-AND-RECOVERY.md).

The schema covers accounts, profile preferences, conditions, allergies and medications, goals, measurements, report files and laboratory results, food composition, diet and consumption records, exercise and lifestyle logs, groceries, reminders, notifications, settings and audit events. Lab definitions and report-level observations represent laboratory tests. Each observation retains the laboratory-specific limits printed on the report and its verification state.

User-owned top-level records point to the account. Nested records inherit ownership through their parent. Deleting an account cascades to its rows. Historical diet and diary entries keep descriptive and nutrient snapshots so a catalog edit or deletion does not change a logged meal. Log records and meal plans are distinct. Services must check ownership of optional cross-record links before creating them.

Canonical storage uses kilograms, centimeters and milliliters for body measurements and fluids. Food quantities store their unit and a gram conversion when available. Nutrient amounts use fixed-precision decimals. A missing nutrient row means unavailable composition data.

Run `npx prisma migrate dev` against the dedicated development database and shadow. Commit generated migration SQL when authorized. For a release, use `npx prisma migrate deploy` with the migration credentials and run `npx prisma generate` before type checking and building. Never use a shared or production schema as the shadow database.

Run `npx prisma db seed` to create missing nutrient definitions, food categories and laboratory test definitions. The seed is idempotent and preserves edited definitions. It creates no accounts, food composition records, medical reports or reference ranges.
