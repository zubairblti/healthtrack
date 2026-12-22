# Owner Manual Acceptance Checklist

Use synthetic names, dates, images and PDFs only. Run on a local E2E account and the isolated `healthtrack_e2e_db`; do not enter real health information. Record browser/OS, viewport, result and defect for each item. Test both light and dark themes where listed.

## Shared checks for every page

- [ ] Open at 375, 768, 1024, 1440 and 1920 CSS-pixel widths. Verify no horizontal page overflow, clipped primary action or obscured content.
- [ ] Starting at the address bar, use Tab/Shift+Tab/Enter/Space/Escape only. Verify visible focus, logical order, working links, and no keyboard trap. Confirm dialogs return focus to their trigger.
- [ ] Check every input has a persistent accessible label, required state and understandable validation. Submit empty, malformed and boundary values. Verify errors are announced and do not erase valid input.
- [ ] Check text, borders, status and focus colors in both themes; do not use color alone for success, warning or error. Verify zoom at 200% and browser text enlargement.
- [ ] Confirm private pages redirect anonymous users to login and one synthetic account cannot access another account’s records or files.
- [ ] Use screen-reader landmarks/headings and inspect buttons with icon-only content for useful names. Verify chart values have a nearby text summary/table or accessible chart description.

## Public authentication pages

| Page | Expected behavior | Validation/error cases |
|---|---|---|
| `/` | Landing page links to sign-in and registration; no private data. | Broken route/link; direct visit while authenticated. |
| `/register` | Create one synthetic user and redirect to sign-in; password is never displayed. | Empty name/email/password, malformed email, duplicate email, password under 12 chars, password over byte limit; generic safe message. |
| `/login` | Correct credentials open own dashboard; session persists across navigation. | Wrong password and unknown email give indistinguishable generic error; repeated attempts are throttled; keyboard submit works. |
| `/forgot-password` | Generic response whether account exists; configured provider sends one-use reset link. | Invalid email; provider missing/failing; expired/used token; no account enumeration or token in logs. |
| `/reset-password` | Valid token accepts a new password and invalidates old sessions. | Missing, expired, reused token; weak password; mismatch; backend failure. |

## Account and health modules

| Page | Expected behavior | Validation/error cases |
|---|---|---|
| `/dashboard` | Greeting, today’s targets/intake and recent trends match synthetic records; empty data shows guidance. | No profile/logs, partial history, failed DB request; no invented values. |
| `/profile` | Save profile, goals, restrictions, allergies and measurements; calculated fields are clearly estimates. | Invalid dates/height/weight, unsupported units, missing required selections; saved values reload. |
| `/nutrition-targets` | Save calorie, macro and micronutrient targets; display units and calculated/entered distinctions. | Negative/zero/unreasonable values, duplicate nutrient, incomplete form; no silent unit conversion. |
| `/food-database` | Search shared/private visible foods, filter category, show source and no-result state. | Empty query, unknown term, category with no matches; confirm another user’s private food is hidden. |
| `/food-database/[foodId]` | Show nutrient values, servings, aliases and provenance for visible item. | Unknown/retired/private-other-user ID returns not found without data leakage. |
| `/food-diary` | Add actual consumed food/recipe with portion and meal; totals and daily summary update. | Missing food, invalid quantity/date, unavailable nutrients; duplicate/failed save message. |
| `/recipes` and `/recipes/[recipeId]` | Create private recipe, compute totals, edit/retire; only owner or shared recipes are visible. | Missing ingredients/servings, invalid grams, retired or another user’s recipe; verify no cross-account content. |
| `/diet-planner` and `/diet-planner/[planId]` | Generate safe 1/7-day plan; lock/regenerate, duplicate, adjust portions and retire/restore as supported; show infeasibility clearly. | Inadequate profile/catalog data, unsafe allergy candidates, invalid portion, non-owner plan ID; no unsafe fallback. |
| `/grocery-list` and `/grocery-list/[listId]` | Create from a plan, edit quantities, mark purchased and preserve ownership. | Empty plan, invalid quantity, another user’s list; ensure no price/budget fields. |
| `/analytics` | Daily/weekly/monthly synthetic trends align with records; explain missing data. | Empty period, mixed missing measurements, invalid date range; PDF export is private and valid. |

## Medical and lifestyle modules

| Page | Expected behavior | Validation/error cases |
|---|---|---|
| `/medical-reports` and `/medical-reports/[reportId]` | Upload synthetic PDF/PNG/JPEG, view owner-only original, extract locally, review and verify extracted values. | Wrong MIME/signature, oversized file, corrupt PDF, OCR failure/timeout, non-owner file ID; do not treat OCR as verified automatically. |
| `/lab-results` | Manually enter synthetic test/value/unit/reference range and verification state; history reflects correct report date. | Invalid number/date/range, missing unit, unverified result; guidance stays educational and conservative. |
| `/workout-planner` | Select synthetic exercise and plan a workout. | Missing exercise/duration, invalid intensity; clear save and failure states. |
| `/workout-history` | Record workout and sets; analytics reflect it. | Invalid duration/repetitions/load, duplicate submit, unavailable exercise. |
| `/water-tracker` | Add/remove synthetic water amount; daily total and history update. | Zero, negative, huge amount, invalid date, duplicate submission. |
| `/sleep-tracker` | Record start/end and duration with local timezone behavior. | End before start, daylight/timezone edge, missing value; clear error. |
| `/reminders` | Create/edit/disable one-time and recurring reminders; read notification state. | Past/invalid time, timezone/DST transition, duplicate worker delivery, worker failure and retry. Do not install a scheduler during this checklist. |
| `/settings` | Manage theme and account preferences; sign-out ends access. | Failed save, stale session after password reset, keyboard access to menus. |

## Administrator and API checks

| Area | Expected behavior | Validation/error cases |
|---|---|---|
| `/admin` | Admin can create/update/retire/restore categories, nutrients, catalog metadata, aliases, values, servings, recipes and run validated dry-run/import flows. Audit actor/action/time is recorded. | Non-admin forbidden; invalid/duplicate import rejected; dry run changes nothing; repeated request does not duplicate; verify audit teardown and FK behavior. |
| `/api/health` | Returns generic no-store healthy response when DB is reachable; generic 503 when unavailable. | Response does not reveal credentials, schema, SQL or stack trace. |
| Account export/report APIs | Authenticated owner gets private no-store JSON/PDF with expected content. | Anonymous 401; other user’s record 404; unsupported report kind rejected. |
| Upload/file and plan PDF APIs | Owner-only file/plan download; safe content disposition and private headers. | Anonymous, wrong owner, missing IDs, invalid Origin and malformed input; no path traversal or public cache. |

## Accessibility review record

The existing browser suite exercised labeled controls, landmarks, dialogs/menu actions and responsive navigation, and it checks the dashboard at five widths plus all workspace routes at 375/1440. Chart sections have headings/labels and Recharts accessibility layers; progress bars have names and values. Shared controls define `focus-visible` styles; Base UI dialog primitives supply dialog behavior. A source review found no confirmed defect to change in this pass. Automated axe checks, measured contrast ratios, complete assistive-technology testing and owner-run keyboard review remain outstanding; do not mark WCAG conformance from these checks alone.
