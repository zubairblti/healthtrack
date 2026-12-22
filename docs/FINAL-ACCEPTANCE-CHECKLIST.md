# Final HealthTrack Acceptance Checklist

Use this checklist with [MASTER-REQUIREMENTS.md](MASTER-REQUIREMENTS.md) and the [Phase D report](PHASE-D-PRODUCTION-READINESS-REPORT.md). “Pass” means evidence exists for the stated local criterion, not that production deployment is approved.

## Product and security acceptance

- [x] All 28 Phase C requirements have a status, evidence and limitation in the Phase C report.
- [x] All 29 Phase D sections have a status in the Phase D report.
- [x] Authentication, ownership checks, report privacy, health check and generic error boundary are present.
- [x] The account E2E covers cross-account report, plan PDF, plan page and recipe page access.
- [x] Nutrition summary transaction, rollback, duplicate and audit-preservation regression coverage passes.
- [x] Playwright and DB integration tests are restricted to `healthtrack_e2e_db` on port 3306.
- [ ] Production mail, HTTPS, DB TLS, secrets, monitoring, supported DB version and operational retention are configured.
- [x] SQL backup exists in protected durable local storage with matching size/checksum.
- [ ] Isolated restore rehearsal and recovery verification are complete.
- [ ] Legacy Windows service cutover checks are complete from an authorized administrator session.
- [ ] Automated scheduler installation is authorized and separately completed.

## Local quality gates

- [x] ESLint.
- [x] TypeScript.
- [x] Vitest: 34 tests.
- [x] Fresh production build.
- [x] Playwright: 12/12 against isolated E2E schema.
- [x] Prisma schema validation.
- [x] Prisma migration status: six migrations found, schema up to date.
- [x] One synthetic local performance baseline recorded for key workflows, database query and bundle/heap sizes.
- [x] Detailed owner manual checklist created in [MANUAL-TESTING-CHECKLIST.md](MANUAL-TESTING-CHECKLIST.md).
- [x] Adapter-backed TLS option added (`DATABASE_SSL=true`) with unit assertion.
- [x] Restricted SQL backup and durable copy under `C:\HealthTrackBackups\20261221-151122` verified; original `%TEMP%` backup preserved.
- [x] Backup checksum and SQL target-scope audit verified (no `USE`, database DDL or qualified schema references).
- [x] Main application counts rechecked read-only: 368 shared foods, 50 nutrients, 685 servings, 0 recipes, 0 medical reports, 1 user.
- [x] Reminder worker one-shot pass verified against the isolated E2E database (`checked=0`, `delivered=0`); no Scheduled Task is registered.
- [ ] Owner manual checklist execution and assistive-technology/contrast audit.
- [ ] Runtime and Prisma migration TLS verified against a configured production-like TLS database.
- [ ] SQL backup restored and checked in a separately authorized recovery schema.
- [ ] Administrator provisions the new recovery schema/account using the exact scoped SQL in [BACKUP-AND-RECOVERY.md](BACKUP-AND-RECOVERY.md); configured migration identity has no global CREATE/CREATE USER/GRANT OPTION.
- [ ] Verified durable copy is replicated off-device with encryption and owner-approved retention.
- [x] npm dependency audit: zero findings at high severity threshold.
- [x] `git diff --check`.

## Data and scope

- [x] Historical approved summary/audit reconciliation is recorded; original cause is unresolved.
- [x] Four port-3306 HealthTrack schemas preserved.
- [x] Legacy data directory and backups preserved; no service shutdown attempted in this pass.
- [x] No pricing/budget feature added.
- [x] No records, database, backup or unrelated XAMPP project deleted or reset.
- [x] No deployment, scheduled task, commit or push performed.

Overall acceptance: **local quality gates pass; production readiness remains blocked** by the unchecked operational items above.
