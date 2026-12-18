import "dotenv/config";
import { readFile } from "node:fs/promises";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { databaseOptions } from "../src/lib/database-options.mjs";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const selection = new Map([
  [171844, "grains"], [171845, "grains"], [168893, "grains"], [168935, "grains"],
  [172421, "legumes"], [173757, "legumes"], [175194, "legumes"], [172448, "legumes"],
  [168463, "vegetables"], [170438, "vegetables"], [169910, "fruit"], [173944, "fruit"],
  [171284, "dairy"], [172217, "dairy"], [171477, "meat"],
  [172183, "eggs"], [173424, "eggs"], [170567, "nuts-and-seeds"],
]);

const mapping = new Map([
  [1003, ["protein", "g"]], [1004, ["fat", "g"]], [1005, ["carbohydrate", "g"]],
  [1008, ["energy", "kcal"]], [1051, ["water", "g"]], [1079, ["fiber", "g"]],
  [1087, ["calcium", "mg"]], [1089, ["iron", "mg"]], [1090, ["magnesium", "mg"]],
  [1091, ["phosphorus", "mg"]], [1092, ["potassium", "mg"]], [1093, ["sodium", "mg"]],
  [1095, ["zinc", "mg"]], [1098, ["copper", "mg"]], [1101, ["manganese", "mg"]],
  [1103, ["selenium", "mcg"]], [1106, ["vitamin-a", "mcg RAE"]], [1109, ["vitamin-e", "mg"]],
  [1114, ["vitamin-d", "mcg"]], [1162, ["vitamin-c", "mg"]], [1165, ["vitamin-b1", "mg"]],
  [1166, ["vitamin-b2", "mg"]], [1170, ["vitamin-b5", "mg"]], [1175, ["vitamin-b6", "mg"]],
  [1178, ["vitamin-b12", "mcg"]], [1180, ["choline", "mg"]], [1190, ["vitamin-b9", "mcg DFE"]],
  [1253, ["cholesterol", "mg"]], [1257, ["trans-fat", "g"]], [1258, ["saturated-fat", "g"]],
  [2000, ["sugar", "g"]],
]);

const sourceName = "USDA FoodData Central SR Legacy (2018)";
const singlePlantFoods = new Set([168893, 168935, 172421, 173757, 175194, 168463, 170438, 169910, 173944, 170567]);
const measures = new Set(["g", "kg", "ml", "cup", "tbsp", "tsp", "piece", "serving", "bowl", "plate", "large", "medium", "small", "slice"]);

const dryRun = process.argv.includes("--dry-run");
const expand = process.argv.includes("--expand");
const input = process.argv.slice(2).find((value) => !value.startsWith("--"));
if (!input) throw new Error("Pass the official extracted SR Legacy JSON file as an argument");
const { SRLegacyFoods } = JSON.parse(await readFile(input, "utf8"));
if (!Array.isArray(SRLegacyFoods)) throw new Error("Expected the official SR Legacy JSON format");
const classify = (food) => {
  const text = `${food.foodCategory?.description ?? ""} ${food.description}`.toLowerCase();
  if (/beverage|drink|coffee|tea|juice/.test(text)) return "beverages";
  if (/oil|shortening|margarine/.test(text)) return "oils";
  if (/fish|seafood|salmon|tuna|shrimp|prawn/.test(text)) return "seafood";
  if (/egg/.test(text)) return "eggs";
  if (/milk|cheese|yogurt|yoghurt|dairy|cream|butter/.test(text)) return "dairy";
  if (/beef|pork|lamb|mutton|goat|chicken|turkey|meat|veal/.test(text)) return "meat";
  if (/nut|seed/.test(text)) return "nuts-and-seeds";
  if (/bean|lentil|chickpea|pea|legume/.test(text)) return "legumes";
  if (/fruit|apple|banana|mango|orange|berry|grape/.test(text)) return "fruit";
  if (/vegetable|carrot|spinach|potato|tomato|onion|pepper|cabbage/.test(text)) return "vegetables";
  if (/bread|cereal|grain|flour|rice|wheat|oat|barley|pasta|biscuit/.test(text)) return "grains";
  return null;
};
const curated = SRLegacyFoods.filter(({ fdcId }) => selection.has(fdcId));
const expanded = expand ? SRLegacyFoods.filter((food) => classify(food)).filter((food) => {
  const codes = new Set(food.foodNutrients?.map(({ nutrient }) => nutrient.id).filter(Number.isInteger));
  return codes.has(1008) && codes.has(1003) && codes.has(1004) && codes.has(1005) && (food.foodPortions ?? []).some(({ gramWeight }) => Number.isFinite(gramWeight) && gramWeight > 0);
}).slice(0, 350) : curated;
const foods = [...new Map(expanded.map((food) => [food.fdcId, food])).values()];
if (!expand && foods.length !== selection.size) throw new Error("One or more curated USDA food records are missing");

const url = new URL(process.env.DATABASE_URL ?? "");
if (url.protocol !== "mysql:" || !url.username || !url.password || url.pathname.length < 2) {
  throw new Error("Set DATABASE_URL to an authenticated MariaDB database before importing");
}
const prisma = new PrismaClient({
  adapter: new PrismaMariaDb({
    ...databaseOptions(process.env.DATABASE_URL), connectionLimit: 2, connectTimeout: 5000,
  }),
});

try {
  const before = await prisma.foodItem.count({ where: { ownerId: null } });
  const [nutrients, categories] = await Promise.all([
    prisma.nutrient.findMany({ select: { id: true, code: true, unit: true } }),
    prisma.foodCategory.findMany({ select: { id: true, slug: true } }),
  ]);
  const nutrientByCode = new Map(nutrients.map((item) => [item.code, item]));
  const categoryBySlug = new Map(categories.map((item) => [item.slug, item.id]));

  let nutrientRecords = 0;
  let servingRecords = 0;
  for (const food of foods) {
    const categoryId = categoryBySlug.get(expand ? classify(food) : selection.get(food.fdcId));
    if (!categoryId) throw new Error("Seed food categories before importing USDA records");
    const sourceKey = String(food.fdcId);
    const sourceUrl = `https://fdc.nal.usda.gov/food-details/${food.fdcId}/nutrients`;
    const rows = new Map();
    for (const { nutrient, amount } of food.foodNutrients) {
      const rule = mapping.get(nutrient.id);
      if (!rule || !Number.isFinite(amount) || amount < 0) continue;
      const [code, unit] = rule;
      const definition = nutrientByCode.get(code);
      if (definition?.unit !== unit) throw new Error(`Unexpected HealthTrack unit for ${code}`);
      if (!rows.has(definition.id)) rows.set(definition.id, { nutrientId: definition.id, per100g: amount, source: sourceUrl });
    }
    if (!rows.has(nutrientByCode.get("energy")?.id)) throw new Error("Selected record does not provide kcal energy");

    const portions = new Map();
    for (const portion of food.foodPortions ?? []) {
      const label = portion.modifier?.trim().slice(0, 80);
      if (!label || !Number.isFinite(portion.gramWeight) || portion.gramWeight <= 0) continue;
      const quantity = portion.amount ?? portion.value;
      if (!Number.isFinite(quantity) || quantity <= 0) continue;
      const token = label.split(/[ ,]+/)[0].toLowerCase();
      portions.set(label, { label, unit: measures.has(token) ? token : "serving", quantity, grams: portion.gramWeight, source: sourceUrl });
    }

    if (dryRun) {
      nutrientRecords += rows.size;
      servingRecords += portions.size;
      continue;
    }
    await prisma.$transaction(async (tx) => {
      const imported = await tx.foodItem.upsert({
        where: { sourceName_sourceKey: { sourceName, sourceKey } },
        create: { name: food.description, sourceName, sourceKey, sourceUrl, categoryId, dietaryTags: singlePlantFoods.has(food.fdcId) ? ["vegetarian", "vegan"] : undefined },
        update: { dietaryTags: singlePlantFoods.has(food.fdcId) ? ["vegetarian", "vegan"] : undefined },
        select: { id: true },
      });
      await tx.foodNutrient.createMany({ data: [...rows.values()].map((row) => ({ foodId: imported.id, ...row })), skipDuplicates: true });
      await tx.foodServing.createMany({ data: [...portions.values()].map((row) => ({ foodId: imported.id, ...row })), skipDuplicates: true });
      nutrientRecords += rows.size;
      servingRecords += portions.size;
    });
  }
  const after = await prisma.foodItem.count({ where: { ownerId: null } });
  console.log(`${dryRun ? "Dry run validated" : "Imported or verified"} ${foods.length} USDA public food records, ${nutrientRecords} nutrient rows and ${servingRecords} serving rows. Shared food count: ${before} -> ${after}.`);
} finally {
  await prisma.$disconnect();
}
