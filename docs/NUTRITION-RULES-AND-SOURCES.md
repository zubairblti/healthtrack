# Nutrition Rules and Sources

HealthTrack uses deterministic calculations and source-backed food records. Food import records must include a source organization, source URL, source key, nutrient units, energy, and serving measurements. The reusable importer is `prisma/import-foods.mjs`.

Existing calculation and target code is in `src/lib/health/profile-estimates.ts`, `src/lib/health/calculations.ts`, `src/lib/nutrition/adult-rules.ts`, and `src/lib/nutrition/targets.ts`. Rule and calculation versions are stored with nutrition targets and diet plans.

The catalog must distinguish raw/cooked preparation and food-specific serving grams. Missing nutrients remain missing; they are never converted into fabricated zeroes. Pakistani foods should be added only from independently verified composition references.

No nutrition recommendation in this project is a diagnosis, medication instruction, supplement prescription, or guarantee of laboratory improvement.
