# Security and Privacy

## Data handled

HealthTrack processes account identifiers, profile and lifestyle measurements, food diaries, nutrition goals, reminders, medical report files and user-entered laboratory results. Treat all account and health data as sensitive. Original report files are kept in MariaDB binary storage, outside the web document root, and returned through owner-scoped private routes. Exports and report responses use private no-store caching.

## Current safeguards

- Passwords are bcrypt-hashed; Auth.js sessions have a bounded lifetime and are checked against the current account session version.
- Password recovery uses random, hashed, single-use expiring tokens and optional Resend email. Email verification is not implemented. Reset email functionality is unavailable until a provider is configured.
- Authentication attempts are rate-limited in the database. Production ingress should add independent abuse controls and monitoring.
- Server actions and API handlers authenticate and scope user records by owner. Administrator role does not grant access to another user’s medical files.
- Medical upload enforces size bounds and PDF/JPEG/PNG signatures. OCR is local, resource bounded and its extracted values require user verification.
- Global response headers set `nosniff`, frame denial, a strict referrer policy and disabled camera/microphone/geolocation. Medical-file responses use a restrictive sandbox CSP.
- Health response reveals only availability, not database details. Error boundary displays a generic message.

## Production requirements

Set a unique secret, canonical HTTPS `NEXTAUTH_URL`, secure cookies at the HTTPS ingress, email provider credentials, ingress rate limits and protected secrets. Keep DB credentials server-side and use separate runtime and migration identities. Set `DATABASE_SSL=true` so adapter-backed app, reminder and import clients validate server TLS using Node’s trusted roots; set strict TLS certificate URL parameters on the Prisma migration URL. The local XAMPP endpoint cannot exercise this setting. Set HSTS at HTTPS ingress after confirming the domain and deployment topology. Review CSP against deployed Next.js assets and OCR/file delivery before rollout.

Define retention, deletion, backup encryption, access review, incident response and jurisdiction-specific privacy handling with the operator. Backups contain sensitive health information and need restricted ACLs and encrypted off-machine copies. The account export includes user-facing records and metadata but does not package medical file bytes; document this limitation to users or implement an approved export workflow before relying on it as a complete portability export.

No legal compliance certification, full OWASP audit, penetration test, WCAG conformance claim or privacy counsel review is asserted.
