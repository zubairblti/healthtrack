import "dotenv/config";
import { readFile } from "node:fs/promises";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const inputPath = process.argv[2];
if (!inputPath) throw new Error("Usage: node prisma/import-foods.mjs path/to/verified-foods.json");

const url = new URL(process.env.DATABASE_URL ?? "");
if (url.protocol !== "mysql:" || !url.username || !url.password || !url.pathname.slice(1)) {
  throw new Error("Set DATABASE_URL to an authenticated MariaDB database before importing");
}

const document = JSON.parse(await readFile(inputPath, "utf8"));
if (!document.source?.name || !document.source?.url || !Array.isArray(document.foods)) {
  throw new Error("Expected { source: { name, url }, foods: [] }");
}

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb({
    host: url.hostname, port: Number(url.port || 3306), user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password), database: decodeURIComponent(url.pathname.slice(1)),
    connectionLimit: 2, connectTimeout: 5000,
  }),
});

function text(value, field, max) {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error(`Invalid ${field}`);
  return value.trim();
}

function number(value, field, positive = false) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < (positive ? Number.EPSILON : 0)) throw new Error(`Invalid ${field}`);
  return value;
}

try {
  const [nutrients, categories] = await Promise.all([
    prisma.nutrient.findMany({ select: { id: true, code: true, unit: true } }),
    prisma.foodCategory.findMany({ select: { id: true, slug: true } }),
  ]);
  const nutrientByCode = new Map(nutrients.map((item) => [item.code, item]));
  const categoryBySlug = new Map(categories.map((item) => [item.slug, item.id]));

  for (const [index, food] of document.foods.entries()) {
    const prefix = `foods[${index}]`;
    const sourceKey = text(food.sourceKey, `${prefix}.sourceKey`, 120);
    const name = text(food.name, `${prefix}.name`, 180);
    const categoryId = categoryBySlug.get(text(food.category, `${prefix}.category`, 80));
    if (!categoryId) throw new Error(`Unknown category for ${prefix}`);
    const sourceUrl = text(food.sourceUrl ?? document.source.url, `${prefix}.sourceUrl`, 500);
    if (!Array.isArray(food.nutrients) || !food.nutrients.length) throw new Error(`Missing nutrients for ${prefix}`);
    const nutrientRows = food.nutrients.map((row) => {
      const code = text(row.code, `${prefix}.nutrient.code`, 80);
      const definition = nutrientByCode.get(code);
      if (!definition || definition.unit !== row.unit) throw new Error(`Unknown nutrient or unit mismatch for ${prefix}: ${code}`);
      return { nutrientId: definition.id, per100g: number(row.per100g, `${prefix}.${code}`), source: sourceUrl };
    });
    if (!nutrientRows.some(({ nutrientId }) => nutrientId === nutrientByCode.get("energy")?.id)) throw new Error(`Energy is required for ${prefix}`);
    const servings = (food.servings ?? []).map((row) => ({
      label: text(row.label, `${prefix}.serving.label`, 80), unit: text(row.unit, `${prefix}.serving.unit`, 24),
      quantity: number(row.quantity, `${prefix}.serving.quantity`, true), grams: number(row.grams, `${prefix}.serving.grams`, true), source: sourceUrl,
    }));

    await prisma.$transaction(async (tx) => {
      const item = await tx.foodItem.upsert({
        where: { sourceName_sourceKey: { sourceName: document.source.name, sourceKey } },
        create: { name, sourceName: document.source.name, sourceKey, sourceUrl, categoryId, dietaryTags: food.dietaryTags ?? undefined, allergenTags: food.allergenTags ?? undefined },
        update: { name, sourceUrl, categoryId, dietaryTags: food.dietaryTags ?? undefined, allergenTags: food.allergenTags ?? undefined },
        select: { id: true },
      });
      await tx.foodNutrient.deleteMany({ where: { foodId: item.id } });
      await tx.foodNutrient.createMany({ data: nutrientRows.map((row) => ({ foodId: item.id, ...row })) });
      for (const serving of servings) await tx.foodServing.upsert({
        where: { foodId_label: { foodId: item.id, label: serving.label } },
        create: { foodId: item.id, ...serving }, update: { ...serving },
      });
    });
  }
  console.log(`Imported or verified ${document.foods.length} source-backed food records.`);
} finally {
  await prisma.$disconnect();
}
