# Maintenance Guide

## Routine checks

- Review `npm audit` and supported Node/Next/MariaDB maintenance windows; update dependencies with lockfile review and the complete acceptance suite.
- Check `/api/health`, service health, disk capacity, database errors, worker failures and authentication throttling without logging credentials or report contents.
- Monitor backup age, checksums and restore rehearsal results. A successful dump alone is not a recovery test.
- Schedule backups only through an operator-approved job with encrypted off-machine retention, monitored success/failure, and a documented restore rehearsal cadence. No backup task or schedule is configured here.
- Review administrator audit entries and access grants. Keep runtime, migration, backup and E2E identities separate.
- Review OCR failures and user verification rates without retaining raw report text in logs.
- Remove expired authentication throttles only through an approved retention procedure. No automated cleanup schedule is installed.

## Reminder worker

`npm run reminders:process` runs a single worker pass. Use only an operator-approved scheduler, a singleton/lease mechanism, timezone-aware configuration and alerting. Automatic scheduler installation remains pending explicit user authorization. Validate duplicate prevention and failure logging before changing cadence.

## Database and data changes

Use reviewed Prisma migrations and preserve point-in-time backups. Run tests against the dedicated E2E database only. Never reuse production as a test target. Keep the legacy instance and backups until explicit cutover acceptance. The local XAMPP instance is not a supported production database baseline.

## User support and incidents

Do not ask users to email medical reports or credentials. Restrict access, preserve relevant logs without report contents, document time and scope, and follow the operator’s privacy and incident-response process. No incident-response service is configured by this repository.
