# Production Deployment Guide

This guide describes prerequisites; no production infrastructure was provisioned in Phase D.

## Required deployment baseline

- Use a supported, patched MariaDB LTS release. The current local XAMPP MariaDB 10.4.32 is development-only and past community support. Select the supported release and patch schedule with the hosting operator.
- Run Node.js supported by the installed Next.js release and build from the committed lockfile in a clean CI/release environment.
- Terminate public traffic at a maintained HTTPS ingress. Configure HSTS, request-size/time limits, rate limiting, secure headers and access logs there.
- Configure database TLS or a trusted private TLS-terminating path. The current `@prisma/adapter-mariadb` pool creation in `src/lib/db.ts` does not pass SSL settings; do not send production health data over an untrusted plaintext network.
- Set `DATABASE_URL` to a least-privilege runtime account, `NEXTAUTH_SECRET` to a unique secret of at least 32 bytes, and `NEXTAUTH_URL` to the canonical HTTPS origin. Configure Resend only if password recovery email is wanted. Do not expose secrets in build output or client environment variables.
- Run schema migration from a controlled release job using migration credentials, not the web runtime identity. Verify migration status and backup before deploy.
- Provide durable restricted backups, a restore rehearsal, centralized redacted logs, uptime/readiness monitoring and incident contacts.

## Release sequence

1. Review the current diff, dependency lockfile and required environment settings.
2. Build and run lint, type, unit, database integration and browser gates in CI using an isolated test DB.
3. Take and checksum a compatible SQL backup; rehearse restore to an isolated schema.
4. Apply reviewed migrations through the release role and check migration status.
5. Deploy the production build, check `/api/health`, sign-in, password recovery (if configured), private report routes and monitoring.
6. Keep the prior artifact and backup under the rollback policy. Do not roll back schema/data without a reviewed compatible recovery plan.

Do not use this document as authorization to migrate or deploy. No scheduler is installed; reminder worker scheduling requires separate explicit authorization and an operator-owned duplicate-safe cadence.
