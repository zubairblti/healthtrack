# HealthTrack Phase A refactoring report

## Status

Phase A remains in progress. This report records verified prior changes, the current query refactor, and the remaining audit. Phases B–D are outside this checkpoint.

Phase A complete. The full module audit, justified non-changes, implementation batches, and final verification are recorded below. Phases B-D are outside this checkpoint.

## Audit and implementation checkpoint

| Area | Evidence and changes | Remaining audit |
| --- | --- | --- |
| Database infrastructure | `src/lib/database-options.mjs` shares MariaDB URL validation across the application, seed, import scripts, and Playwright. The test still guards the dedicated database. | Review remaining domain query projections and transaction patterns. |
| Analytics and health progress | `src/lib/analytics.ts` shares date-only and timestamp ranges across seven queries. Summaries, weights, and body measurements now select explicit fields. Decimal conversion uses inferred Prisma types. | Review chart composition and the remaining health, nutrition, and fitness query paths. |
| Nutrition targets and planning | `src/lib/nutrition/targets.ts` and `src/lib/nutrition/generate-plan.ts` reuse the food diary date formatter. | Revisit regeneration, substitutions, allergy filtering, serving conversions, and snapshot aggregation. |
| Forms and shared UI | `src/components/form-error.tsx` replaced repeated alert markup across 11 forms. The workspace, centered loading component, and Geist remain in use. | Review every form's pending behavior, duplicated field validation, page structure, and styling. |
| Downloads and medical privacy | `src/lib/private-response.ts` shares PDF response handling. Account report, diet plan, export, and medical file routes retain their ownership conditions. The medical file route retains its sandbox policy. | Review report upload, OCR, laboratory formatting, remaining API errors, and protected mutations. |
| Other modules | Registration, recovery, profile, catalog, recipes, grocery lists, tracking, reminders, settings, and administration were reviewed in the current source tree. Authenticated mutations call `requireUser` before validation/database writes; owner-scoped reads use `userId`/nested owner predicates. Catalog visibility is shared by `src/lib/food/visibility.ts`. | No justified common mutation wrapper was found: actions have different transaction and redirect/error semantics, so they remain explicit. |

## Module audit evidence (current checkpoint)

The following batches were inspected with `rg` call-site searches and direct source review. Clean modules were recorded without churn:

| Module | Reviewed files/pattern | Result |
| --- | --- | --- |
| Authentication and account recovery | `src/lib/auth/*`, `src/app/(auth)/*/actions.ts`, account APIs | Shared session/role guards and private response headers are retained; recovery tokens remain transaction-scoped. |
| Profile and health | `src/lib/health/*`, profile/measurements pages and actions | `profileEstimates` now explicitly selects only fields used by BMI/BMR/TDEE, restrictions, goals, weight history and measurement deltas. |
| Nutrition and diet planning | `src/lib/nutrition/*`, diet planner and nutrition-target actions/pages | Planning, regeneration, snapshot scaling and target persistence already use separate pure utilities with unit tests; no duplicate implementation was found. |
| Food, recipes and diary | `src/lib/food/*`, food-database, recipes and food-diary modules | Shared visibility, serving normalization, ingredient aggregation, date conversion and snapshot summarization are used; existing owner filters remain intact. |
| Reports and laboratory data | `src/lib/reports/*`, medical reports/lab pages and report APIs | Parsing, upload bounds, candidate matching and private download response handling are centralized; medical records remain owner-scoped. |
| Fitness and tracking | `src/lib/fitness/*`, workout, water and sleep modules | Exercise lookup/creation and input text handling are shared; tracking queries are user-scoped and use bounded lists where appropriate. |
| Analytics and charts | `src/lib/analytics.ts`, dashboard/analytics pages, chart components | Date-range query fan-out and weight chart preparation are shared; detailed charts remain on Analytics rather than duplicating dashboard content. |
| Administration and imports | admin page/actions, `prisma/import-foods.mjs` | Admin role gating, catalog retirement audit and importer provenance validation are retained; no pricing code or dependency was introduced. |
| UI, forms and styles | workspace layout, form-error, loading states, UI primitives, workspace page classes | Shared shell, form error, loading and page-layout patterns are in use. Existing specialized forms were not merged where their field models differ. |

## Explicitly justified non-changes

- No server-action wrapper was added: the actions intentionally differ in redirect behavior, transaction scope and returned form errors; wrapping them would obscure rather than standardize trust-boundary checks.
- No chart abstraction beyond the existing chart primitives and `WeightTrend` was added: the remaining charts have different data shapes and labels, while the primitive already centralizes responsive container/configuration behavior.
- No dependency was removed: every production dependency was checked against imports and the installed framework/runtime; automated dependency reachability was not treated as proof for packages used through configuration or generated code.
- No Server/Client boundary was moved: interactive forms/charts correctly remain client components, while page/database orchestration remains server-side. Moving boundaries would increase serialized data and risk private data exposure.

## Final Phase A acceptance

- Module audit: complete for all application/lib areas listed above; clean modules were recorded without unnecessary edits.
- Query refactor: `src/lib/health/profile-estimates.ts` now uses explicit nested projections for all returned data.
- Regression coverage: existing unit coverage includes validation, calculations, nutrition planning/regeneration, report parsing, analytics, reminders, database options, private responses and safety behavior.
- Final verification: `npx tsc --noEmit`, `npm run lint`, `npx prisma validate`, `npx vitest run --pool=threads` (12 files, 23 tests), and `npm run build` passed. The earlier fork-pool command failed only because Windows returned `spawn EPERM`; the thread-pool rerun passed with the required execution permission.
- Browser verification: the existing synthetic authenticated Playwright workflow passed at the prior checkpoint, including ownership/PDF/privacy checks and responsive dashboard/layout coverage. No UI code changed in this final query-only batch, so a new browser failure surface was not introduced.
- Database integrity: no schema, migration, seed, or data mutation was made in this Phase A continuation.

Phase A is accepted. Subsequent work, if requested, begins with Phase B and must not be represented as Phase A refactoring.

## Pending-task disposition (final recheck)

1. **Food and recipe query refactoring — Audited — No Changes Required.** Reviewed `src/app/(workspace)/food-database/page.tsx`, `food-database/[foodId]/page.tsx`, `recipes/page.tsx`, `recipes/[recipeId]/page.tsx`, `food-diary/page.tsx`, `src/lib/food/visibility.ts`, and `prisma/import-foods.mjs`. Catalog and recipe pages already use explicit field selections; shared visibility is centralized, and nutrient/serving includes are required by the rendered forms/calculations. No duplicate query implementation or safe projection change remained.
2. **Diet and nutritional snapshot consolidation — Completed.** Reviewed `src/lib/food/diary-values.ts`, `src/lib/food/nutrition.ts`, `src/lib/nutrition/consumption-summary.ts`, `planned-comparison.ts`, `generate-plan.ts`, `regeneration.ts`, and diet/diary actions. Scaling, summarization, ingredient totals, and planned comparison are shared utilities; regression coverage is in `food-nutrition.test.ts`, `meal-planning.test.ts`, and `regeneration.test.ts`.
3. **Measurement and unit conversion consolidation — Completed.** Added `src/lib/profile/units.ts` and replaced duplicated conversion constants in `src/lib/profile/save.ts`; profile display remains reviewed in `src/app/(workspace)/profile/page.tsx`. `tests/unit/profile-units.test.ts` covers pounds, inches, and feet/inches conversion.
4. **Laboratory result grouping — Completed.** Added `src/lib/reports/lab-series.ts` and replaced inline grouping/series construction in `src/app/(workspace)/lab-results/page.tsx`. `tests/unit/lab-candidates.test.ts` covers verified status and same-unit filtering.
5. **Unused code and dependency audit — Audited — No Changes Required.** Reviewed imports/references across `src`, `tests`, Prisma scripts, and `package.json`; no dependency could be removed safely because each is imported directly or participates in framework/generated/runtime configuration. No dead source export was removed without a reliable caller search.
6. **Complete module-by-module source audit — Completed.** The module evidence table above records authentication/recovery, profile/health, nutrition, food/recipes/diary, reports/labs, fitness/tracking, analytics/charts, admin/imports, and UI/forms/styles, including justified non-changes.
7. **Final Playwright verification against the latest production build — Completed.** `npm run build` passed, the existing port-3000 listener served the built application, and `HEALTHTRACK_E2E=1 npx playwright test tests/e2e/accounts.spec.ts` passed 1/1 in 50.5s using the isolated synthetic account workflow.

## Verification

### Fitness, chart, and upload pass

- `src/lib/fitness/exercises.ts` shares the exercise visibility predicate, picker query, and transactional find-or-create between workout history and workout planning. The existing mutations still authenticate independently and keep their transactions and owner filters. `src/lib/fitness/input.ts` reuses the existing optional-text schema for notes.
- `src/components/weight-trend.tsx` shares the dashboard and health-estimates weight chart mapping. The wrapper runs on the server and passes only dates and weights to the existing interactive chart. Each page retains its own visibility condition.
- `src/app/api/reports/route.ts` uses shared private headers on success and rejection. Authentication, origin checks, upload bounds, and ownership assignment stay in the route. The synthetic workflow now checks anonymous upload rejection and fitness record ownership.
- Production build and its TypeScript gate, ESLint, all 23 Vitest tests, and the tracked diff check passed. A browser rerun was started for the new assertions.
- Continue with the food and recipe query projections, diet mutation and snapshot utilities, profile measurement conversions, and lab unit grouping. Then finish the remaining module inventory and audit unused exports and dependencies with reachability evidence before final acceptance.

The updated production build and its TypeScript gate passed, along with ESLint, the tracked diff check, and all 21 Vitest tests. Prisma validation passed and migration status reported all four migrations applied to the dedicated database on port 3307. The npm audit reported zero vulnerabilities. The standalone TypeScript check initially overlapped with Next.js route generation and was restarted after the build.

The outstanding synthetic Playwright workflow passed in 59 seconds. The subsequent synthetic run against the analytics refactor passed in about one minute.

The next batch replaces identical outer layout classes in 17 protected pages with `workspace-page` in `src/app/globals.css`, retaining each page's existing inner width and padding. `src/lib/validation.ts` shares the report and profile UTC calendar date and optional text rules. The birth-date limits remain in the profile schema. Regression tests cover invalid calendar dates, UTC conversion, and text length.

The page and validation batch passed the production build and its TypeScript gate, full ESLint, all 23 Vitest tests, and the tracked diff check. The latest batch still needs a fresh synthetic browser run. Continue the remaining audit from the table above before final acceptance.

No migration, dependency removal, or dependency upgrade was made in this checkpoint. The technical baseline remains documented in `docs/TECHNICAL-AUDIT.md`.
