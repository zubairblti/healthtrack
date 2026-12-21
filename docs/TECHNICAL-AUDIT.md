# HealthTrack technical audit

**Status: Phase 0 complete.** Prisma 7.10.1 is installed with both online npm audits reporting zero known vulnerabilities. HealthTrack now uses a separate supported MariaDB instance with a password-protected runtime account and separate migration credentials.

## Baseline Prisma dependency findings

Before remediation, the Prisma CLI and Client were both 6.19.3. The CLI resolved `@prisma/config@6.19.3`, which brought in both affected packages.

| Installed package | First patched release | Advisory |
| --- | --- | --- |
| `deepmerge-ts@7.1.5` | 8.0.0 | [GHSA-ggr8-5vv4-36mx](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) |
| `effect@3.21.0` | 3.22.1 | [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) |

These are availability risks in specific dependency code paths. The relationships above establish that both packages are present through Prisma configuration tooling. The starter has no Prisma-backed requests and the audit did not establish whether production requests in a future application could reach those code paths. Keep Prisma tooling and configuration inputs under developer control and verify the production artifact's package graph before deploying.

The registry listed Prisma 8.0.0-rc.43 under `latest` and 7.10.1 under `prev`. The latest stable GitHub release inspected was 7.10.1. Its config package pins `deepmerge-ts@8.0.2` and `effect@3.20.0`, so it resolves only the first advisory. The upstream Effect update request was open when checked. Prisma 7 documents MariaDB adapter support, but runtime and migration compatibility still need verification against this database. No package upgrade or override was applied. [Prisma releases](https://github.com/prisma/orm/releases) · [Upstream Effect update](https://github.com/prisma/orm/issues/31125) · [Prisma database drivers](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/database-drivers)

The baseline registry audit suggested a forced change to Prisma 6.12.0. The approved experiment below evaluated a stable Prisma 7 release with a scoped Effect override.

## Installation scripts and linting

| Pending script from `npm install-scripts ls` | Purpose and decision |
| --- | --- |
| `@prisma/client@6.19.3` | Postinstall sets up generated-client stubs and can run generation. Explicit generation passed with the current checkout. Approval deferred. |
| `@prisma/engines@6.19.3` | Postinstall provisions Prisma engine binaries. The CLI obtained its engine during verification. Reassess the hook during a clean install of the remediated graph. |
| `prisma@6.19.3` | Preinstall delegates to Prisma's environment checks. Reassess the script for the selected release. |
| `core-js@3.51.0` | Postinstall displays project funding information. No application requirement. |
| `tesseract.js@7.0.0` | Postinstall invokes Open Collective messaging. Local OCR passed without approving it. |

The npm script approval configuration was not changed. Tesseract.js recognized text from a synthetic PNG using its local Node worker and a pinned English model downloaded before recognition. The fixture and language asset were removed after the test. PDF extraction and the application OCR workflow belong to Phase 5. [Tesseract.js local installation](https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md)

ESLint 9.39.5 passes with `eslint-config-next@16.5.2`. The configuration package allows ESLint 9 and newer, but the installed import, JSX accessibility and React plugins only declare support through ESLint 9. Retain ESLint 9 until the full plugin set supports the newer major. The mobile hook's `useSyncExternalStore` implementation remains in place. [Next.js ESLint configuration](https://nextjs.org/docs/pages/api-reference/config/eslint)

## Apache and secrets

XAMPP's Apache configuration uses `C:/xampp/htdocs` as its document root and permits overrides. The repository now has a root `.htaccess` that denies direct access to the checkout. Live requests to `package.json`, source, Prisma schema, `.env` and Git configuration under `/healthtrack/` returned HTTP 403. Next.js still served HTTP 200 on port 3000. Move the checkout outside Apache's document root when relocation is approved. Store future report uploads outside the web document root. [Apache authorization documentation](https://httpd.apache.org/docs/2.4/mod/mod_authz_core.html)

`.env.example` contains placeholders for the database connection. Git ignores the live `.env`, private data paths and SQL backups. The Prisma migration directory now permits version-controlled SQL. The initial tracked-file check found no environment file or SQL backup.

## Verification results

| Check | Result |
| --- | --- |
| `npm audit --offline=false --fetch-retries=0` | Failed with four high-severity findings in the Prisma chain. |
| `npm audit --omit=dev --offline=false --fetch-retries=0` | Failed with the same four findings. Default offline audit results were discarded. |
| `npx --no-install prisma validate` | Passed. |
| `npx --no-install prisma generate` | Passed. Prisma Client 6.19.3 generated successfully. |
| `prisma db execute --stdin --schema prisma/schema.prisma` with `SELECT 1;` | Passed against the configured MariaDB database without writes. |
| `npx --no-install tsc --noEmit` | Passed. |
| `npx --no-install eslint .` | Passed. |
| `npm run build` | Passed on retry with subprocess permission. The initial attempt hit sandbox `spawn EPERM`. |
| `npm run dev -- --hostname 127.0.0.1` | The startup retry reported an existing development server for this checkout. The existing server returned HTTP 200 on `localhost:3000`. |
| Local OCR smoke test | Passed with the synthetic fixture. |
| Apache access checks | Passed. The checked direct paths returned HTTP 403. |

Prisma validation and generation initially failed because the engine download was blocked. Both passed on retry with network access. Repeat all dependency, database and application checks after remediation.

## Approved isolated Prisma 7 experiment

The experiment used a temporary copy outside the Apache document root. It ran on Windows x64 with Node.js 24.20.0, npm 11.19.0, TypeScript 5.9.3 and Next.js 16.5.2. A separate MariaDB 10.4.32 process used its own temporary data directory, loopback port 33317, a schema-scoped synthetic account, and separate development, shadow and deployment schemas. The experiment did not copy the original environment file or connect to the existing HealthTrack database. The temporary server was shut down and its data directory and credentials removed after verification.

### Configuration tested

1. Pin `prisma`, `@prisma/client` and `@prisma/adapter-mariadb` to 7.10.1. Add a direct development dependency on `dotenv` for the CLI configuration. The test installed dotenv 17.4.2.
2. Set the package type to `module`. Retain the existing TypeScript module and bundler resolution settings. Keep the `prisma-client` generator and explicit output path, with ESM output for the tested Node/Next.js setup.
3. Keep `provider = "mysql"` in the schema for MariaDB. Move the connection URL into `prisma.config.ts`, load the CLI environment with `dotenv/config`, and remove the v6 `engine: "classic"` setting. The experiment used a separate shadow URL for `migrate dev`.
4. Construct the runtime client with `PrismaMariaDb` and explicit host, port, decoded credentials, database name and pool settings. The temporary route used the Node runtime and created its connection on request. Review driver pool settings and connection ownership when integrating the persistent app client. [Prisma 7 upgrade guide](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7) · [Prisma pool defaults](https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool)
5. Use the following package override. The npm registry confirmed that 3.22.1 exists, and the GitHub advisory identifies it as the first patched Effect release. [Effect advisory](https://github.com/advisories/GHSA-7589-6fvf-x4pw)

```json
{
  "overrides": {
    "@prisma/config@7.10.1": {
      "effect": "3.22.1"
    }
  }
}
```

### Verified results

| Check | Result |
| --- | --- |
| Installed dependency tree | `npm ls --all` exited 0. CLI, Client and adapter resolved to 7.10.1. The adapter used `mariadb@3.5.4`. Prisma config resolved to `deepmerge-ts@8.0.2` and the scoped `effect@3.22.1`. |
| Full online npm audit | Passed, zero vulnerabilities reported. |
| Production online npm audit | Passed, zero vulnerabilities reported. |
| Prisma validation and client generation | Passed with Prisma 7.10.1 on Node 24. |
| Migration development and status | `migrate dev` created and applied a synthetic migration using the dedicated shadow database. `migrate status` reported up to date. |
| Migration deployment | `migrate deploy` detected no pending migrations on the development schema and applied the migration successfully to the separate empty deployment schema. Deployment status reported up to date. |
| MariaDB runtime | Vitest verified the connected schema, create/read/update/delete, decimal round-trip, interactive commit, and rollback after a duplicate-key error. |
| TypeScript, ESLint and production build | `tsc --noEmit`, `eslint .` and `npm run build` passed in the temporary copy. |
| Production HTTP smoke test | Both the home page and the temporary Prisma-backed route returned HTTP 200. The route queried the isolated database and reported zero remaining fixture rows. |
| Local OCR | Tesseract.js recognized the synthetic PNG using a local pinned English model. |

### Compatibility and supply-chain notes

- The Effect override changes a version that Prisma pins exactly. The tested config loading, generation and migration paths passed. Re-evaluate the override on every Prisma upgrade and remove it when an upstream stable release ships a patched dependency. [Prisma upstream Effect issue](https://github.com/prisma/orm/issues/31125)
- The stable CLI brought in a prerelease-tagged Prisma engine build and Prisma Studio's alpha `@visx` transitive packages. The experiment did not install the Prisma 8 release candidate or select those transitive versions directly. Prisma Studio was outside the runtime test scope.
- npm exposed attestation metadata for the client and adapter, and none for the CLI at 7.10.1. The CLI provenance gap is an outstanding supply-chain consideration. An audit reporting zero vulnerabilities does not verify build provenance. [Prisma CLI provenance issue](https://github.com/prisma/orm/issues/30850)
- npm flagged four unreviewed installation hooks. Prisma's preinstall performs environment checks and the engines package's postinstall provisions engines. Prisma validation and generation passed without changing the approval settings. The `core-js` and `tesseract.js` hooks are funding messages, and OCR passed with the existing protections. The Prisma 7 client did not appear in the pending-hook list.
- npm emitted an end-of-support warning for ESLint 9.39.5. Keep the tested lint configuration for this migration and track a compatible upgrade across the Next.js plugin graph separately.

## Main checkout migration

After approval, the main checkout adopted the experiment's exact manifest and lockfile. Prisma config loads the existing environment through `dotenv/config`; the shadow database URL is optional because the existing environment has no dedicated shadow database. The schema uses the same ESM generator and MySQL connector as the experiment. The synthetic model, migration, route and fixtures stayed in the experiment. The existing database and environment file were used only for read-only connectivity checks.

### Dependency and security verification

- `npm ci` succeeded against the approved lockfile after the existing Next.js process released a native module lock. The installed dependency graph matched the candidate. `npm ls --all` exited zero, and the main manifest and lockfile matched the tested copies byte for byte.
- Both online vulnerability audits completed successfully with zero reported vulnerabilities, including `npm audit --omit=dev`. The installed Prisma CLI, client and MariaDB adapter are all 7.10.1. The adapter resolves `mariadb@3.5.4`. The config package resolves `deepmerge-ts@8.0.2` and the scoped `effect@3.22.1`.
- npm's published signing key verified the Prisma CLI registry signature against the lockfile integrity digest. The CLI still lacks an npm source provenance attestation, so the registry verification establishes package integrity without establishing a source-to-build link. The exact pin and verified lockfile reduce resolution and tampering risk. Keep the CLI in development and build tooling and continue to track upstream provenance. [npm registry signature documentation](https://docs.npmjs.com/about-registry-signatures/) · [Prisma CLI provenance issue](https://github.com/prisma/orm/issues/30850)
- The stable release's lockfile includes `@prisma/engines-version@8.1.0-1.d1b3f377ca835d73fd50954a5e22128b9ebdd6b8` and alpha `@visx` packages under Prisma Studio. The engine build ran successfully during validation, generation and the isolated migration tests. Studio is outside the app runtime and was outside test scope. These upstream transitive versions remain a compatibility and supply-chain risk to review on upgrades. Prisma 8 remains outside the selected package set.
- The scoped override is temporary technical debt. Remove it after a stable Prisma release officially pins a patched Effect version, the installed graph resolves only unaffected versions on this dependency path without the override, and both audits plus the Prisma and MariaDB verification pass again.

### Installation hook decisions

| Pending hook | Purpose | Decision |
| --- | --- | --- |
| `prisma@7.10.1` | Preinstall performs environment checks. | Leave pending. Node 24 compatibility and explicit CLI commands were verified. |
| `@prisma/engines@7.10.1` | Postinstall prepares native engine binaries. | Leave pending. Prisma obtained a working Windows engine through explicit validation and generation. Reassess on clean automation hosts if explicit provisioning fails. |
| `core-js@3.51.0` | Postinstall prints funding information. | Leave pending. No requirement for verification or runtime use. |
| `tesseract.js@7.0.0` | Postinstall prints Open Collective messaging. | Leave pending. The local OCR smoke test passed. |

Project and global script policies were left in place. ESLint 9.39.5 remains temporarily because the current releases of the React, import and JSX accessibility plugins used by the Next.js configuration still exclude ESLint 10 from their peer ranges. ESLint 9 reached end of life on 6 August 2026. Track a compatible plugin set before upgrading. [ESLint version support](https://eslint.org/version-support/)

### Main checkout checks

| Check | Actual result |
| --- | --- |
| Prisma schema validation and generation | Passed. Prisma Client 7.10.1 generated from the main schema. |
| Read-only database connectivity | Passed via Prisma CLI and the installed MariaDB adapter. No migrations, writes or resets were run against the existing database. |
| TypeScript and ESLint | `tsc --noEmit` and `eslint .` both exited zero. |
| Local OCR | Passed with a synthetic PNG and a local English model using the main checkout's Tesseract.js installation. |
| Production build and startup | `npm run build` passed. The production server returned HTTP 200 on loopback and was shut down after the check. |
| Development startup | The restarted dev server returned HTTP 200 on `127.0.0.1:3000`. |
| Apache and Git file protection | Direct Apache requests for the environment file, Git config, Prisma schema, package manifest and source returned HTTP 403. Git still ignores `.env` and backups and allows the environment template and Prisma migration SQL. |

### Retired XAMPP database connection

The original XAMPP HealthTrack URL authenticated as passwordless `root`. The instance listens on `0.0.0.0:3306` and remains in place for existing XAMPP projects. A read-only inventory of its `healthtrack_db` showed no tables, views, routines or events, so there were no application records to transfer. No XAMPP configuration, account, service or data was changed.

MariaDB 10.4 community maintenance ended on 18 June 2024. Use a current patched release on a maintained branch for production and verify restoration, migrations and runtime queries there. HealthTrack's dedicated 11.4 LTS branch is maintained through May 2029. [MariaDB Foundation maintenance policy](https://mariadb.org/about/)

### Dedicated MariaDB verification

- Installed the official stable Windows x64 MariaDB 11.4.14 ZIP. GPG verified the manifest against MariaDB's published fingerprint `177F4010FE56CA3336300305F1656F24C74CD1D8`. The ZIP matched the signed SHA-256 `9d9b410eb7b65f6616f29d933d76ee90cf7af4ba179a2d437e0f09f5bf6650df`. [Release announcement](https://mariadb.org/mariadb-server-12-3-11-8-11-4-and-10-11-q4-2026-maintenance-releases/) · [Signing key](https://mariadb.org/new-gpg-release-key-rpms/)
- Registered the manual-start Windows service `HealthTrackMariaDB` under Local Service with its own service SID, installation directory, restricted data directory and configuration. System tables and accounts were initialized offline. The existing XAMPP process on port 3306 and the new service on `127.0.0.1:3307` answered independent queries as MariaDB 10.4.32 and 11.4.14, respectively.
- Verified that the runtime account has only SELECT, INSERT, UPDATE and DELETE on `healthtrack_db` and receives access denied on the shadow schema. The maintenance account has schema-scoped migration privileges on `healthtrack_db` and `healthtrack_shadow`. Credentials are held in the ignored local `.env`, whose filesystem ACL grants access to the current user, administrators and SYSTEM. Apache returned HTTP 403 for the file.
- Verified Prisma validation, client generation and a read-only CLI query after cutover. Before cutover, applied a synthetic migration to the empty shadow schema, verified migration status, and passed Prisma Client CRUD, decimal round-trip, transaction commit and rollback checks on the dedicated service. Removed the two synthetic tables and verified the shadow schema was empty afterward. A preliminary deploy was rejected because the fixture pointed its migration and shadow URLs to the same schema. The retry omitted the shadow URL for the disposable deploy. The live configuration uses distinct schemas.
- Retained the pinned npm graph, ESLint version and existing lifecycle-script restrictions. The database cutover did not change the dependency graph. [Operations and rollback](DEPLOYMENT.md)

### Rollback

The four pre-migration files were copied and hash-verified at `%TEMP%\healthtrack-prisma6-rollback-20261216-160722`. If rollback is needed, stop the HealthTrack dev process to release Windows native module locks. Copy back only `package.json`, `package-lock.json`, `prisma.config.ts` and `prisma/schema.prisma` from that directory, run `npm ci` and `npx --no-install prisma generate`, then repeat validation, audits and smoke tests. The rollback reopens the recorded Prisma 6 vulnerabilities. The main migration made no SQL changes, so this rollback is filesystem-only.
