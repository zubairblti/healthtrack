# HealthTrack Phase C Functionality Report

## Current checkpoint

- Fresh production build and isolated combined Playwright run passed 12/12, including the broad and sequential regressions. The combined run logged an audit foreign-key error during teardown. A follow-up audit run passed after the assertion was scoped to the exact actor, action and food. TypeScript, ESLint, Vitest (33 tests), Prisma validation and main migration status (six migrations), npm audit and Git diff checks passed.
- The original numbered 28-section requirements list was unavailable in the checked-in requirements and current attachment, which references the list without reproducing it. Full reconciliation and the port-3307 service shutdown remain open. The USDA catalog still lacks broader verified Pakistani coverage, and scheduler installation remains pending authorization.

- `admin-audit.spec.ts` passed independently in 5.7 seconds. Together with the prior independent authorization and category/nutrient passes, all nine focused files have an individual pass.

- `admin-recipes.spec.ts` and `admin-retirement.spec.ts` passed independently in 3.2 seconds each for shared recipe creation and food retirement/restoration.

- `admin-import.spec.ts` passed independently in 3.2 seconds for invalid dry-run rejection.

- `admin-nutrient-servings.spec.ts` passed independently in 3.0 seconds for control visibility. Mutation coverage remains unverified by this spec.

- `admin-food-aliases.spec.ts` passed independently in 4.4 seconds with alias persistence, sidebar navigation to Food database, and search by alias.

- `admin-food-management.spec.ts` passed independently in 3.5 seconds, confirming the committed name and source URL and the reloaded form.

- `accounts.spec.ts` passed independently in 42.3 seconds on the isolated XAMPP E2E schema, including the precise allergy refusal and a persisted seven-day plan after clearing the allergy.

- The planner fixture previously used prefixed category slugs. The production planner only queries canonical slugs, so it saw zero eligible fixtures even after clearing the allergy. The fixture now uses canonical category and nutrient lookup rows with synthetic food values and run-scoped food cleanup. A direct optimizer check using six candidates, three meals and a 2,238 kcal target produced seven days, with 1,912.5 kcal on day one. The browser workflow asserts the exact insufficient-food response, zero persisted plans on refusal, and seven persisted days after clearing the allergy.
- Food management previously submitted an empty source URL. The existing server action requires an HTTP(S) source URL, so the focused spec now supplies one and checks both persisted fields and the reloaded form.

## Port-3306 cutover checkpoint (2026-12-18)

- HealthTrack now uses XAMPP MariaDB 10.4.32 on `127.0.0.1:3306`; the preserved 11.4 `HealthTrackMariaDB` service on port 3307 remains rollback-only.
- The repaired XAMPP instance passes `CHECK TABLE` for `mysql.global_priv` and `mysql.tables_priv`. Main and E2E schemas contain all six Prisma migrations; main counts verify 368 shared foods, 50 nutrients, 685 servings, 1 recipe and 2 medical reports.
- Prisma validation/status, TypeScript, production build, Vitest (17 files/33 tests), ESLint and dependency audit pass. Runtime access is isolated from the shadow schema and E2E access is denied to `healthtrack_db`.
- The sequential administrator browser regression passes against the isolated E2E server on port 3306. The broad administrator workflow still times out in its later alias/retirement/recipe path. The user workflow requires its full verified catalog fixture in the isolated E2E database and is not yet claimed complete.
- The nine independent administrator specifications and final 3307 shutdown remain open. No unsupported Phase C closure claim is made.
- Current continuation: the isolated user fixture now creates six synthetic foods with explicit allergen tags, canonical nutrient definitions, servings and source provenance. The user workflow reaches both conservative allergy infeasibility and post-allergy planning; the remaining post-allergy planner fixture still reports insufficient eligible combinations and needs numeric fixture calibration.
- Independent specifications added: authorization and categories/nutrients pass independently. Food metadata management currently fails its database readback after the form mutation; the remaining seven specifications are not yet claimed complete.

Phase C implementation is in progress. This checkpoint extends the safe, evidence-supported administrator catalog, nutrition planning and reminder-worker slices without claiming fabricated food data or unsupported clinical treatment rules.

## Latest verification checkpoint (2026-12-18)

- Shared recipe administration is now rendered at `/admin`: administrators can edit shared recipe metadata and instructions, select a verified food serving, enter a quantity, save the calculated gram amount, and remove ingredients. Existing actions retain administrator authorization and audit logging.
- Elevated Windows execution resolved the prior `spawn EPERM`: Prisma reports all 5 migrations applied on `127.0.0.1:3307`; `npm run build` completed including TypeScript; the full Vitest suite passed with 16 files and 30 tests; and the isolated Playwright workflow passed 1/1 in 36.5 seconds.
- The official USDA FoodData Central Foundation Foods archive was inspected and retained locally under the ignored `data/usda/` directory; its supporting-table contents were not used for import. The compatible SR Legacy JSON release was used instead.

## Implemented in this checkpoint

- Shared recipes now have non-destructive `retiredAt` lifecycle management in migration `20261218130000_shared_recipe_lifecycle`. Administrators can create, edit, retire, restore, and manage ingredients from `/admin`; active recipe browsers, diary selection, recipe detail access, and diary logging exclude retired shared recipes while historical rows remain preserved.
- USDA SR Legacy April 2018 JSON was downloaded from the official USDA FoodData Central release and imported through `prisma/import-usda.mjs`. Mapping uses FDC IDs as source keys, USDA nutrient IDs to existing HealthTrack nutrient codes/units, curated HealthTrack categories, and only USDA-provided measured portions. Dry run and import each validated 18 foods, 537 nutrient rows, and 46 serving rows; shared-food count was 18 before and 18 after because the import is idempotent. No records were rejected in the curated selection.
- The previously downloaded Foundation Foods CSV was inspected and correctly identified as supporting tables without the complete food table needed for this import; the SR Legacy JSON release supplied the compatible authoritative records instead.
- Expansion mode was added to `prisma/import-usda.mjs`. It selected 350 distinct SR Legacy records with energy, protein, carbohydrate, fat, and at least one USDA measured portion; conservative title/category classification covered the existing HealthTrack food categories. Import increased shared foods from 18 to 368. The expanded import created/verified 9,845 nutrient rows and 639 measured serving rows; no selected records were rejected. Language aliases were not generated because the USDA source does not provide verified Urdu or Roman Urdu names.
- The latest production build passed and the existing isolated Playwright workflow passed 1/1 in 44.4 seconds after expansion. It covers registration, authorization denial, profile, targets, food search, recipe creation, diary consumption, planner, analytics, PDFs, reminders, notifications, fitness, water, sleep, medical upload/download/OCR, responsive widths, and theme persistence.
- Dedicated admin/import/recipe-lifecycle browser coverage is still not present as separate Playwright specifications; those workflows are not marked browser-verified.
- A dedicated `tests/e2e/admin-phase-c.spec.ts` was added with isolated administrator and regular-user accounts. Diagnosis verified administrator login, category mutation commit, and direct MariaDB readback on port 3307. The browser run then stalls at the next sequential server-action interaction on the same hydrated admin page; it is recorded as failed, not passed. The general user workflow remains passed.
- Root cause was identified and fixed: admin category and nutrient inputs used `[a-z0-9-]` patterns rejected by Chromium's `v` regular-expression semantics, producing a browser console hydration error. The patterns now escape the hyphen. The minimal `tests/e2e/admin-sequential.spec.ts` passes category creation followed by nutrient creation sequentially in 4.3 seconds. The broad admin spec still requires a clean rerun after its later alias/navigation assertions were adjusted and is not marked passed.
- A repository-wide pattern audit found no other pattern attributes. The existing user workflow also received a strict-mode-safe `main.first()` assertion. The minimal sequential administrator workflow passes; the broad administrator workflow was not completed in the final run and Phase C is not declared closed.
- `tests/unit/phase-c-nutrition-acceptance.test.ts` adds measurable seven-day deterministic plan, practical-portion, nutrient-gap, missing-data, allergy alternative, and infeasible-constraint regressions. The full suite now passes 17 files and 33 tests.

- Administrator catalog search, pagination, safe retirement and audited restoration at `/admin`.
- Server-side administrator authorization remains enforced by `requireAdmin` in every catalog mutation.
- Reminder creation now uses the authenticated user time zone and supports once, daily and weekly recurrence.
- Added `npm run reminders:process`, a one-shot transactional worker command that claims due reminders and creates private in-app notifications with duplicate protection.
- Existing importer, recipe, nutrition, medical confirmation, food diary, planner, grocery, PDF and Phase B UI implementations were preserved.
- Diet generation now filters verified catalog allergen metadata against user allergies conservatively; if safe metadata is unavailable, the candidate is excluded and infeasibility is reported instead of silently relaxing safety.
- Administrator catalog queries support server-side search and bounded pagination while preserving owner-null shared catalog scope.
- Added `src/lib/food/importer.ts` as the shared JSON/CSV parser, validator and transactional importer for the admin UI.
- Added `src/app/(workspace)/admin/import-form.tsx`, downloadable JSON/CSV templates, dry-run validation, row-scoped validation errors, audit-backed import history, category creation, nutrient definition creation, and catalog food metadata editing.
- Added daily, weekly and monthly nutrition PDF report variants to the authenticated private report route and Analytics download links.
- Added `scripts/process-reminders.ps1` for an administrator-approved Windows scheduler action and per-reminder failure logging so failed deliveries remain retryable on the next pass.
- Added administrator nutrient-value and serving-measurement upsert forms with owner-null shared-food checks and audit records.
- Added `src/lib/nutrition/food-alternatives.ts` for deterministic nutrient-difference comparison and allergen-filtered alternative ranking; substitutions now enforce the same allergy metadata boundary.
- Added the authenticated `planned` PDF report with planned, consumed and adherence columns from ownership-scoped plan comparisons.
- Added a versioned conservative medical-nutrition guidance layer for verified numeric lab markers; it emits educational references and explicit non-diagnostic limitations and is stored with generated plans.
- Added deterministic `nutrientGapScore` output for optimizer consumers, including coverage and deficit values while preserving unavailable nutrient data as unavailable rather than silently treating it as zero.
- Added the non-destructive `FoodAlias` migration (`20261218070607_add_food_aliases`) with normalized uniqueness, language metadata, administrator save/remove actions, audit logging, and alias-aware food search.

## Verification for this checkpoint

- `npx tsc --noEmit`: passed.
- `npm run lint`: passed.
- `npx vitest run --pool=threads`: previously passed 15 files and 28 tests; the latest focused optimizer, medical-rule and alternative tests passed 3 files and 5 tests, including unavailable-data and non-diagnostic safety cases.
- `npm run build`: passed through the approved Windows execution path.
- `npx prisma validate` and `npx prisma migrate status`: passed; database remains up to date on port 3307.
- FoodAlias migration applied successfully to `healthtrack_db` at `127.0.0.1:3307`; existing five migrations are up to date and Prisma Client was regenerated.
- No migration was required for this batch.

## Explicit limitations

Import history is intentionally audit-backed. Alias save/remove server actions are implemented, but the compact admin page still needs the final alias form wiring and browser acceptance. Shared recipe ingredient administrator CRUD, richer micronutrient alternative display, catalog expansion from an authoritative Pakistani dataset, and external scheduler installation remain separate work and are not represented as complete here. The optimizer remains deterministic and bounded rather than a clinical optimizer. Medical guidance is educational only: no diagnosis, thresholds or treatment prescriptions are generated. The worker is one-shot and is not claimed to be continuously scheduled. Full browser acceptance coverage for these Phase C additions remains outstanding.

No pricing, budget, currency, cost, paid AI, diagnosis, treatment prescription, database reset, or Phase D functionality was added.
