# Backup and Recovery

## Current state

The existing restricted JSON snapshot created for the approved two-record reconciliation is a row-level comparison artifact, not a complete SQL backup and not evidence of a tested disaster-recovery path. A SHA-256 was recorded with that snapshot in the Phase C report. Do not treat it as a standalone restorable backup.

During Phase D, attempts to use the installed MariaDB dump clients failed before database authentication because the client could not load its authentication plugin (`mysql.dll`). No backup was claimed from those attempts and no restore was attempted. A verified full SQL backup and recovery rehearsal remain production blockers.

## Required operating procedure

1. Use an authorized backup identity with only required read/lock/view/trigger privileges and an approved MariaDB client matching the server authentication plugins.
2. Dump `healthtrack_db` over the approved protected connection with a consistent snapshot for InnoDB, including schema, routines/events/triggers if used. Never print credentials in command lines or logs.
3. Write to a restricted directory outside the web root. Record size, SHA-256, timestamp, server/client versions, schema and operator. Encrypt off-machine copies and verify ACLs.
4. Restore into a newly created isolated recovery schema or host, never over the active application DB. Validate migration status, foreign keys, representative account-owned rows, food counts and report-file retrieval with test credentials.
5. Record restore duration and recovery point. Approve RPO/RTO with the operator; none is currently established.
6. Keep rollback copies and old database data/configuration until the replacement and restore rehearsal are accepted.

Never use an E2E database as a backup target or restore source for production. Never run destructive restore commands against any of the four retained port-3306 schemas. Preserve historic backups until a separately authorized retention policy says otherwise.
