# HealthTrack Final Functional Testing Report

Date: 2026-12-22. This checkpoint records the authorized database-account restoration and verification. No unrelated XAMPP, port-3307, deployment, scheduler, commit, or push changes were made.

## Summary

The profile save feedback fix is in place. The profile transaction persists through the shared Prisma adapter; successful submissions now remain on the profile page and show a success status, while database failures return a generic actionable error. A synthetic browser workflow passed creation, persistence, refresh, logout/login, derived dashboard display, and profile update checks against the isolated E2E database during this session.

The application has substantial existing coverage across profiles, nutrition calculations, medical uploads/OCR, laboratory verification, recipes, meal planning, diary, workouts, water, sleep, analytics, PDFs, reminders, notifications, and administration. The confirmed blocker was database provisioning, not application URL parsing: XAMPP MariaDB was listening on port 3306, but its account table contained only `root` and `pma`; the configured runtime, migration, and E2E identities were absent, so all three connections returned MariaDB 1045. The three missing configured identities were restored with their existing `.env` passwords and documented schema-scoped grants. No application root fallback or bypass was introduced.

## Functional review

| Area | Evidence reviewed or run | Result and limits |
|---|---|---|
| Profile and health calculations | Profile action, save transaction, display mapping, unit helpers, `health.test.ts`, `profile-units.test.ts`; synthetic browser regression | Metric storage conversions are tested: lb to kg, inches to cm, and feet/inches to cm. Age uses completed UTC years. BMI uses kg/m² and adult category boundaries. Resting energy uses the Mifflin–St Jeor adult equation. Dashboard showed a saved-profile resting-energy estimate in the synthetic browser run. The app’s activity multipliers (1.4/1.55/1.7/1.9/2.2) are implementation heuristics, not a universally validated TDEE equation; results remain estimates. Profile change propagation to the saved target action is covered by existing browser workflow. No medical-grade accuracy claim is made. |
| Medical reports and labs | `accounts.spec.ts` synthetic PDF upload, OCR extraction, private download, manual lab entry, user verification and report-range display; ownership/anonymous-access assertions | The account browser workflow passed once in this session. OCR remains unverified until user confirmation; only verified supported numeric markers with supported units enter guidance. OCR quality depends on input image/PDF and is not guaranteed. No real report or personal medical data was used. |
| Nutrition engine | `food-nutrition.test.ts`, `nutrition-rules.test.ts`, `medical-nutrition-rules.test.ts`, `food-alternatives.test.ts`, `meal-planning.test.ts`, `phase-c-nutrition-acceptance.test.ts`, and `phase6_9-safety.test.ts` | Deterministic scaling, nutrient totals, target rules, missing-data handling, allergy filtering, and medical guardrails are covered by unit tests. Macro distribution and activity multipliers are product heuristics; targets are estimates, not individualized clinical prescriptions. Abnormal lab values are not diagnoses or treatment instructions. |
| Catalog and recipes | 368-food/50-nutrient/685-serving read-only inventory; account browser recipe creation and quantity workflow; importer/nutrition unit tests; full admin catalog browser suite | The count check was read-only and did not change main records. USDA-derived catalog provenance is documented. Existing known limitation: the accepted 368-food catalog does not establish comprehensive Pakistani prepared-food coverage or verified multilingual aliases. No nutritional values were fabricated. |
| Seven-day planner | Account E2E covers seven-day plan creation and daily plan items; meal planning/regeneration/safety unit tests cover optimizer and plan actions | Seven days were persisted in the successful account browser workflow. Existing coverage includes locks, regeneration and alternatives in focused tests. Portions and achievable target gaps depend on catalog nutrient and serving completeness; impossible targets are surfaced rather than silently claimed met. |
| Food diary | Account E2E covers recipe consumption, quantity edit and persisted item count; diary nutrient calculation unit tests | Existing browser flow verifies actual consumption and quantity changes. Planned-versus-consumed and missing nutrient values are represented in existing code/tests. Full browser regression passed after account restoration. |
| Fitness and lifestyle | Account E2E covers workout, water, sleep and dashboard routes; analytics and reminder unit tests | Synthetic workflow exercised workout creation, water, sleep, and analytics navigation. Historical chart series depend on recorded measurements and events; sparse data appropriately limits trends. |
| Dashboard and analytics | Synthetic dashboard estimate assertion; analytics period tests; full account E2E route and PDF coverage | Saved health profile values feed dashboard estimates. Empty data limits available trend points. Full browser regression passed after account restoration. |
| Reports and other features | Account E2E checks four authenticated private PDFs, private medical download, reminder notification delivery, recipe, grocery and ownership paths; all admin E2E specs | Account and administrator workflows passed in the complete 12-test browser regression. |
| UI and accessibility | Existing account E2E checks responsive route widths and themes; source review of labels, status/error roles, charts and dialogs; profile success feedback regression | Profile success uses `role=status`, validation and save errors use the shared alert. Prior Phase D review documents limits: no full WCAG conformance claim, measured contrast sweep, assistive-technology matrix, or owner visual acceptance across every page. |

## Calculation spot checks

The implementation is consistent with these calculations:

- BMI: `weightKg / (heightCm / 100)²`.
- Mifflin–St Jeor resting energy for adults: `10 × kg + 6.25 × cm − 5 × age + 5` for the male equation and minus 161 for the female equation.
- Macronutrient energy check: protein and carbohydrate at 4 kcal/g and fat at 9 kcal/g; the tested 20/50/30 split sums to the configured energy target before rounding.
- Fiber target: 14 g per 1,000 kcal, as documented in project rules.

The BMR function is named `restingEnergy`; it is a prediction, not a measured basal rate. Activity factors and macro percentages remain configurable product rules rather than claims that a single ratio fits every person. The Mifflin–St Jeor source reports the sex-separated simplified equations and studied ages 19–78: [original study abstract, PubMed](https://pubmed.ncbi.nlm.nih.gov/2305711/). Adult BMI category framing is consistent with [CDC adult BMI categories](https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html). BMI is a screening measure and does not directly measure body fat.

## Confirmed fix and files

- `src/app/(workspace)/profile/actions.ts`: return success state instead of redirecting away; catch persistence failures and return a non-sensitive error.
- `src/app/(workspace)/profile/form.tsx`: show the success state with an accessible status role.
- `tests/e2e/accounts.spec.ts`: create/update persistence, refresh, logout/login, and estimate regression checks.
- `docs/FINAL-FUNCTIONAL-TESTING-REPORT.md`: this checkpoint and owner guidance.

No application database code, schema, seed, or environment configuration was changed. The authorized MariaDB account/grant restoration is documented below.

## Verification results

- TypeScript: passed (`npx tsc --noEmit`).
- ESLint: passed (`npm run lint`).
- Full Vitest: 18 files, 34 tests passed with `--pool=threads --maxWorkers=1`. The previous 34-test checkpoint is reconciled as 33 unit tests plus one DB integration test; no unit coverage was removed.
- Prisma schema validation: passed.
- Prisma migration status: passed; six migrations found and the schema is up to date at `127.0.0.1:3306/healthtrack_db`. `npx prisma validate` also passed.
- Production build: passed after the profile feedback change.
- `git diff --check`: passed before this report was added; rerun after final edits.
- Full 12-test Playwright suite: 12/12 passed against the isolated `127.0.0.1:3306/healthtrack_e2e_db`. The account workflow verified profile save/retrieval, refresh, logout/login, dashboard derivation, and private feature flows; administrator specifications also passed.
- Dependency audit: not rerun; no dependency changed. The prior Phase D report records zero high-severity findings at that checkpoint.

## Database and safety

Read-only inspection confirmed XAMPP MariaDB is listening on `0.0.0.0:3306` and the `HealthTrackMariaDB` legacy service remains running and untouched. Before provisioning, all three configured HealthTrack identities were absent while `healthtrack_db`, `healthtrack_shadow`, and `healthtrack_e2e_db` existed. The authorized local administrator connection created only those three missing accounts at `127.0.0.1` using the existing environment-file passwords, then applied the documented least-privilege grants: runtime and E2E DML/execute rights on their application schemas; migration DDL rights on `healthtrack_db` and schema-scoped rights on the existing shadow schema. No schema, table, existing record, unrelated account, or port-3307 service was changed; E2E synthetic records were created and cleaned up by the tests.

## Confirmed root cause and required intervention

The port-3306 cutover left the HealthTrack schemas present but did not leave the dedicated identities/grants required by the current `.env`. The application loads `.env` through the normal server process; no inherited `DATABASE_URL`, `MIGRATION_DATABASE_URL`, `E2E_DATABASE_URL`, or `DATABASE_SSL` environment variables override it. URL parsing resolves to `127.0.0.1:3306` and the expected database names/users; passwords contain no URL-reserved characters requiring encoding, and `DATABASE_SSL` is unset so the local adapter does not request TLS. Runtime, integration, seed/import utilities, and E2E fixtures all use the same `databaseOptions` decoding path and `PrismaMariaDb` adapter. Recent code changes altered the intended port from 3307 to 3306 and added optional TLS, but did not cause the 1045: the live 3306 MariaDB account table lacked the configured identities altogether. Restoring only those accounts and grants resolved the blocker.

The authorized administrator intervention restored only the missing HealthTrack identity records and schema-scoped grants. No port-3307 or application configuration change was needed, and the application continues to use its dedicated runtime identity rather than `root`.

## Remaining limitations and owner checks

1. Keep the restored account passwords in the untracked environment/credential store; no passwords are included here.
2. Keep integration and browser tests pointed only at `healthtrack_e2e_db`.
3. Manually inspect representative catalog rows against their source documents, including raw/cooked preparations, egg parts, Pakistani dishes, household servings, and aliases. Add only independently verified data.
4. Owner manually check each page with keyboard-only navigation, screen reader, visible focus, high contrast/light/dark themes, and narrow mobile widths. Automated route checks do not certify accessibility.
5. Check profile-derived BMI, resting energy, target, activity and goal changes with synthetic profiles and clinician review before using them for personal decisions.

No database recreation, password reset, port-3307 service change, scheduler, deployment, commit, or push was performed.
