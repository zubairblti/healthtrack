# Nutrition data sources

The starter catalog imports 18 records from USDA FoodData Central SR Legacy, April 2018. They include commercially prepared chapati or roti and naan, plain cooked lentils, chickpeas and red kidney beans, and common produce, dairy and protein foods. The USDA records describe the exact preparation listed on each item. They do not represent all Pakistani recipes or ingredients. [USDA download and documentation](https://fdc.nal.usda.gov/download-datasets/) · [USDA data type comparison](https://fdc.nal.usda.gov/data-documentation/)

Download and extract the official SR Legacy JSON archive, run `npx prisma db seed`, then run `node prisma/import-usda.mjs path/to/extracted.json`. The import checks that each curated FDC ID exists, stores its original title and link, and inserts missing verified nutrient mappings and measured serving weights. Repeating the import preserves existing edits and avoids duplicates. USDA publishes FoodData Central data under CC0. [USDA API guide and data license](https://fdc.nal.usda.gov/api-guide/)

The importer maps kcal, gram, milligram and microgram quantities to the corresponding HealthTrack definitions. It does not substitute energy in kJ for kcal, vitamin A IU for RAE, or folate total for DFE. Blank source values are unavailable. A measured zero remains a zero. Missing local foods or a product with a verified label can be recorded as private foods; enter only known values per 100 g and record its actual serving weight.

The USDA source carries no HealthTrack financial data or halal certification.

## Reusable verified-food importer

`node prisma/import-foods.mjs path/to/verified-foods.json` imports any verified source using the runtime `DATABASE_URL`. It requires a source name and URL, stable source keys, an existing seeded category, at least one nutrient including energy, matching HealthTrack nutrient units, and positive serving quantities where supplied. Records are upserted by `(sourceName, sourceKey)`, nutrient rows are replaced atomically, and serving rows are upserted. The importer never creates values, prices or source claims; the input dataset remains responsible for provenance and verification.

Example shape:

```json
{
  "source": { "name": "Verified Pakistani composition study", "url": "https://example.invalid/dataset" },
  "foods": [{
    "sourceKey": "food-001", "name": "Verified food", "category": "legumes",
    "nutrients": [{ "code": "energy", "unit": "kcal", "per100g": 100 }],
    "servings": [{ "label": "1 serving", "unit": "serving", "quantity": 1, "grams": 100 }]
  }]
}
```
