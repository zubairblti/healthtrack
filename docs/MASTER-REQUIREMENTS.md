# HealthTrack Master Requirements

## Product scope

HealthTrack provides personalized health, nutrition, fitness and lifestyle tracking for Pakistani users and foods. Plans use health profile, medical evidence, goals, activity, nutrition targets, allergies, intolerances, dietary restrictions, preferences, household serving sizes and food availability.

Financial planning and food pricing are permanently out of scope. The application must not collect, store, import, display or calculate budgets, prices, costs, currencies, market sources or price locations. This applies to profiles, onboarding, food, recipes, plans, regeneration, groceries, analytics, exports, administration, APIs, tests and future phases.

## Health and nutrition

- Capture age, sex/gender, height, weight, BMI, BMR, TDEE, activity, gym usage and fitness goals.
- Capture medical reports, laboratory results, conditions, allergies, intolerances, medications and clinician restrictions.
- Support weight loss, fat loss, maintenance, weight gain and muscle gain.
- Track calories, macronutrients, vitamins, minerals, deficiencies and nutritional gaps.
- Support Pakistani foods, homemade recipes, household serving conversions and food preferences.
- Generate personalized one-day and seven-day plans with safe filtering, nutrient targets, variety, substitutions, portion adjustment, meal locking, duplication and meal/day regeneration.
- Preserve medical safety rules and refuse unsafe or insufficiently verified recommendations.
- Track actual consumption and planned-versus-consumed nutrition analytics.
- Generate grocery lists containing only food name, quantity, unit, category and purchased status.
- Export health, nutrition and plan data without financial fields or pricing information.

## Food data and recipes

- Maintain verified nutrient composition, serving conversions, allergen metadata, dietary tags and source provenance.
- Expand the Pakistani catalog with verified preparations and homemade recipes; never invent nutrient values or source claims.
- Provide an idempotent bulk importer for verified food and nutrient datasets.
- Allow private recipes and substitutions while preserving nutrition snapshots and safety checks.

## Administration and platform

- Provide ownership-scoped administrator controls for food, nutrient, medical and reference data maintenance without pricing management.
- Provide complete health, nutrition, fitness, sleep, hydration, food diary and adherence analytics.
- Deliver reminders and notifications with user controls.
- Maintain responsive accessible UI, authenticated APIs, audit logging, rate limits, private exports and integration/browser coverage.

## Delivery priorities

1. Comprehensive verified Pakistani food database and bulk importer.
2. Pakistani homemade recipes and serving conversions.
3. Nutrient-target-aware planning and safe regeneration.
4. Medical-report-based nutrition planning.
5. Administrator panel and complete health/nutrition analytics.
6. Fitness, lifestyle, notifications, responsive UX and security/integration testing.

Every future change must preserve this scope and must not reintroduce financial planning or food pricing.
