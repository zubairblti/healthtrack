/* The importer accepts the generated Prisma client and is shared by the server action and CLI. */
/* eslint-disable @typescript-eslint/no-explicit-any */

type ImportDocument = { source: { name: string; url: string }; foods: Array<Record<string, unknown>> };

const text = (value: unknown, field: string, max: number) => {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error(`Invalid ${field}`);
  return value.trim();
};
const positive = (value: unknown, field: string) => {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) throw new Error(`Invalid ${field}`);
  return value;
};

export function parseImportText(textValue: string, fileName: string): unknown {
  if (fileName.toLowerCase().endsWith(".json")) return JSON.parse(textValue);
  const splitCsvLine = (line: string) => { const values: string[] = []; let value = ""; let quoted = false; for (let index = 0; index < line.length; index++) { const char = line[index]; if (char === '"' && line[index + 1] === '"' && quoted) { value += '"'; index++; } else if (char === '"') quoted = !quoted; else if (char === "," && !quoted) { values.push(value.trim()); value = ""; } else value += char; } values.push(value.trim()); return values; };
  const rows = textValue.trim().split(/\r?\n/).map(splitCsvLine);
  const [headers, ...values] = rows;
  if (!headers?.length || !headers.includes("sourceKey") || !headers.includes("name") || !headers.includes("category")) throw new Error("CSV requires sourceKey,name,category and nutrient JSON columns");
  const parsedFoods = values.map((row) => { const item = Object.fromEntries(headers.map((header, index) => [header, row[index] ?? ""])); for (const key of ["nutrients", "servings", "dietaryTags", "allergenTags"]) if (typeof item[key] === "string" && item[key]) item[key] = JSON.parse(item[key] as string); return item; });
  const first = parsedFoods[0] ?? {};
  return { source: { name: String(first.sourceName ?? ""), url: String(first.sourceUrl ?? "") }, foods: parsedFoods };
}

export async function validateImportDocument(prisma: any, raw: unknown): Promise<ImportDocument> {
  if (!raw || typeof raw !== "object") throw new Error("Import must be an object");
  const document = raw as Partial<ImportDocument>;
  const source = { name: text(document.source?.name, "source.name", 120), url: text(document.source?.url, "source.url", 500) };
  if (!Array.isArray(document.foods) || !document.foods.length) throw new Error("Import must contain foods");
  const [nutrients, categories] = await Promise.all([
    prisma.nutrient.findMany({ select: { id: true, code: true, unit: true } }),
    prisma.foodCategory.findMany({ select: { id: true, slug: true } }),
  ]);
  const nutrientByCode = new Map<string, any>(nutrients.map((item: any) => [item.code, item]));
  const categoryBySlug = new Map<string, string>(categories.map((item: any) => [item.slug, item.id]));
  const foods = document.foods.map((food, index) => {
    const prefix = `foods[${index}]`;
    const sourceKey = text(food.sourceKey, `${prefix}.sourceKey`, 120);
    const name = text(food.name, `${prefix}.name`, 180);
    const category = text(food.category, `${prefix}.category`, 80);
    const categoryId = categoryBySlug.get(category);
    if (!categoryId) throw new Error(`Unknown category for ${prefix}`);
    const sourceUrl = text(food.sourceUrl ?? source.url, `${prefix}.sourceUrl`, 500);
    if (!Array.isArray(food.nutrients) || !food.nutrients.length) throw new Error(`Missing nutrients for ${prefix}`);
    const nutrientRows = food.nutrients.map((row: any) => {
      const definition = nutrientByCode.get(text(row.code, `${prefix}.nutrient.code`, 80));
      if (!definition || definition.unit !== row.unit) throw new Error(`Unknown nutrient or unit mismatch for ${prefix}`);
      return { nutrientId: definition.id, per100g: positive(row.per100g, `${prefix}.${row.code}`), source: sourceUrl };
    });
    if (!nutrientRows.some(({ nutrientId }) => nutrientId === nutrientByCode.get("energy")?.id)) throw new Error(`Energy is required for ${prefix}`);
    const servings = (Array.isArray(food.servings) ? food.servings : []).map((row: any) => ({ label: text(row.label, `${prefix}.serving.label`, 80), unit: text(row.unit, `${prefix}.serving.unit`, 24), quantity: positive(row.quantity, `${prefix}.serving.quantity`), grams: positive(row.grams, `${prefix}.serving.grams`), source: sourceUrl }));
    return { sourceKey, name, categoryId, sourceUrl, nutrientRows, servings, dietaryTags: food.dietaryTags, allergenTags: food.allergenTags };
  });
  return { source, foods } as ImportDocument;
}

export async function applyImport(prisma: any, document: any, actorId?: string) {
  let imported = 0;
  await prisma.$transaction(async (tx: any) => {
    for (const food of document.foods) {
      const item = await tx.foodItem.upsert({ where: { sourceName_sourceKey: { sourceName: document.source.name, sourceKey: food.sourceKey } }, create: { name: food.name, sourceName: document.source.name, sourceKey: food.sourceKey, sourceUrl: food.sourceUrl, categoryId: food.categoryId, dietaryTags: food.dietaryTags, allergenTags: food.allergenTags }, update: { name: food.name, sourceUrl: food.sourceUrl, categoryId: food.categoryId, dietaryTags: food.dietaryTags, allergenTags: food.allergenTags }, select: { id: true } });
      await tx.foodNutrient.deleteMany({ where: { foodId: item.id } });
      await tx.foodNutrient.createMany({ data: food.nutrientRows.map((row: any) => ({ foodId: item.id, ...row })) });
      for (const serving of food.servings) await tx.foodServing.upsert({ where: { foodId_label: { foodId: item.id, label: serving.label } }, create: { foodId: item.id, ...serving }, update: { ...serving } });
      imported++;
    }
    if (actorId) await tx.auditLog.create({ data: { actorId, action: "admin.food_import", resourceType: "FoodItem", resourceId: document.source.name } });
  });
  return imported;
}
