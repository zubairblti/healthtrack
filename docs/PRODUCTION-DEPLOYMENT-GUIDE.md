# Production Deployment Guide

This guide describes prerequisites; no production infrastructure was provisioned in Phase D.

## Required deployment baseline

- Use a supported, patched MariaDB LTS release. MariaDB Foundation currently lists 11.4 community maintenance through 2029-05-29 and 11.8 through 2028-06-04; prefer a currently patched LTS supported by the hosting operator. Local XAMPP MariaDB 10.4.32 reached end of support on 2024-06-18 and is development-only. See the [MariaDB maintenance table](https://mariadb.org/about/).
- Run Node.js supported by the installed Next.js release and build from the committed lockfile in a clean CI/release environment.
- Terminate public traffic at a maintained HTTPS ingress. Configure HSTS, request-size/time limits, rate limiting, secure headers and access logs there.
- Configure and verify database TLS. Set `DATABASE_SSL=true` for adapter-backed app, reminder worker and data utility connections; the driver validates TLS certificates using Node’s trust store. The server must present a trusted certificate. See [MariaDB Connector/Node.js TLS options](https://mariadb.com/docs/connectors/mariadb-connector-nodejs/node-js-connection-options). For Prisma CLI migrations, configure `MIGRATION_DATABASE_URL` with an appropriate certificate and strict SSL URL settings (`sslaccept=strict`, plus `sslcert` when needed); the runtime flag does not change Prisma CLI URL behavior. Do not use `accept_invalid_certs` in production.
- Set `DATABASE_URL` to a least-privilege runtime account, `NEXTAUTH_SECRET` to a unique secret of at least 32 bytes, and `NEXTAUTH_URL` to the canonical HTTPS origin. Configure Resend only if password recovery email is wanted. Do not expose secrets in build output or client environment variables.
- Run schema migration from a controlled release job using migration credentials, not the web runtime identity. Verify migration status and backup before deploy.
- Provide durable restricted backups, a restore rehearsal, centralized redacted logs, uptime/readiness monitoring and incident contacts.

## Environment variable inventory

| Variable | Production use |
|---|---|
| `DATABASE_URL` | Required server-only runtime DB connection with a least-privilege account. |
| `DATABASE_SSL` | Set exactly `true` when the configured MariaDB server presents a trusted TLS certificate. |
| `NODE_EXTRA_CA_CERTS` | Optional PEM CA bundle path when the production DB certificate chain is not in Node’s default trust store; set before process start. |
| `NEXTAUTH_SECRET` | Required random secret, at least 32 bytes; keep in the secret manager. |
| `NEXTAUTH_URL` | Required canonical public HTTPS origin; controls Auth.js callback/origin behavior. |
| `MIGRATION_DATABASE_URL` | Release/migration identity only; strict TLS URL settings and CA as appropriate. Never give it to the web runtime. |
| `SHADOW_DATABASE_URL` | Development-only shadow; never point at production. Omit from production runtime. |
| `RESEND_API_KEY`, `HEALTHTRACK_EMAIL_FROM` | Optional password-recovery email configuration. Email verification is not implemented. |
| `HEALTHTRACK_OCR_DATA_DIR` | Optional local directory containing OCR language models; provision and restrict it outside the web root. |
| `E2E_DATABASE_URL`, `HEALTHTRACK_E2E` | Local test-only values. Never configure them in production. |

The installed Next.js 16 line is Active LTS under the [Next.js support policy](https://nextjs.org/support-policy); use a currently supported Node.js release meeting the [Next.js 16 runtime requirements](https://nextjs.org/docs/app/guides/upgrading/version-16). The current local Node 24 runtime builds successfully; deployment must independently verify the selected host/runtime image.

## Release sequence

1. Review the current diff, dependency lockfile and required environment settings.
2. Build and run lint, type, unit, database integration and browser gates in CI using an isolated test DB.
3. Take and checksum a compatible SQL backup; rehearse restore to an isolated schema.
4. Apply reviewed migrations through the release role and check migration status.
5. Deploy the production build, check `/api/health`, sign-in, password recovery (if configured), private report routes and monitoring.
6. Keep the prior artifact and backup under the rollback policy. Do not roll back schema/data without a reviewed compatible recovery plan.

The current `DATABASE_SSL` default is false for the local XAMPP server. No production TLS endpoint or certificate has been configured or tested here. HTTPS ingress and database TLS are separate requirements.

Do not use this document as authorization to migrate or deploy. No scheduler is installed; reminder worker scheduling requires separate explicit authorization and an operator-owned duplicate-safe cadence.
