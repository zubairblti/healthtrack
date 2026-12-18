import type { PrismaClient } from "../../src/generated/prisma/client";

export async function seedSyntheticCatalog(prisma: PrismaClient, suffix: string) {
  const nutrients = await Promise.all([
    ["energy", "Synthetic energy", "kcal"], ["protein", "Synthetic protein", "g"],
    ["carbohydrate", "Synthetic carbohydrate", "g"], ["fat", "Synthetic fat", "g"], ["fiber", "Synthetic fiber", "g"],
    ["iron", "Synthetic iron", "mg"], ["calcium", "Synthetic calcium", "mg"], ["magnesium", "Synthetic magnesium", "mg"],
    ["zinc", "Synthetic zinc", "mg"], ["vitamin-d", "Synthetic vitamin D", "mcg"], ["vitamin-b12", "Synthetic vitamin B12", "mcg"],
  ].map(([code, name, unit]) => prisma.nutrient.upsert({ where: { code }, create: { code, name, unit }, update: {} })));
  const definitions = [
    ["grains", "Synthetic grains", "Synthetic grain"], ["legumes", "Synthetic legumes", "Synthetic lentil"],
    ["eggs", "Synthetic eggs", "Synthetic egg"], ["meat", "Synthetic meat", "Synthetic chicken"],
    ["vegetables", "Synthetic vegetables", "Synthetic spinach"], ["fruit", "Synthetic fruit", "Synthetic banana"],
  ] as const;
  const categories = await Promise.all(definitions.map(([slug, name]) => prisma.foodCategory.upsert({ where: { slug }, create: { slug, name }, update: {} })));
  const foods = await Promise.all(definitions.map(async ([, , name], index) => prisma.foodItem.create({
    data: {
      name: `${name} ${suffix}`, sourceName: "HealthTrack Synthetic E2E", sourceKey: `${suffix}-${index}`,
      categoryId: categories[index].id, dietaryTags: ["halal"], allergenTags: ["synthetic allergen"],
        nutrients: { create: nutrients.map((nutrient, nutrientIndex) => ({ nutrientId: nutrient.id, per100g: [150, 10, 20, 5, 3, 2, 50, 20, 2, 0.5, 0.1][nutrientIndex], source: "synthetic E2E fixture" })) },
      servings: { create: { label: "1 synthetic serving", unit: "serving", quantity: 1, grams: 100, source: "synthetic E2E fixture" } },
    }, select: { id: true, name: true },
  })));
  return { foods, cleanup: async () => {
    await prisma.foodItem.deleteMany({ where: { sourceName: "HealthTrack Synthetic E2E", sourceKey: { startsWith: `${suffix}-` } } });
  } };
}
