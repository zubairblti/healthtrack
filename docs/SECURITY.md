# HealthTrack security and privacy

The local Next.js listener is on loopback, Apache denies access to the checkout, and the dedicated supported MariaDB service uses a distinct loopback port. The runtime account has schema-scoped DML access. The migration account has scoped schema privileges. Keep the ignored environment file ACL limited to the account running the app, administrators and SYSTEM. [Database operations](DEPLOYMENT.md)

Passwords use bcrypt with a cost of 12 and server-side input limits. Auth.js credential sessions expire and protected routes check the current session version against the database. Password changes and resets invalidate older sessions. Recovery tokens are random, hashed, single use and expire after 30 minutes. Auth endpoints use per-address fixed-window throttling. Configure ingress-level throttling, monitoring and deletion of old rate-limit rows before deploying a public service.

Original medical reports are stored as bounded binary values in the dedicated MariaDB data directory outside Apache's document root. Application access checks report ownership even for administrator accounts. Database export and report responses are private and use no-store caching. Backup files contain the same private records and must receive equivalent encryption and access controls. Treat backup restores and purges as separately authorized data operations.

This is a development build. Production readiness still requires HTTPS, database backup and restoration rehearsals, health-data privacy review, deployment-specific rate limits, tests of cross-account operations across all features, and review of final data retention policies.
