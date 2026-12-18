"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { applyImport, parseImportText, validateImportDocument } from "@/lib/food/importer";

export async function retireCatalogFood(foodId: string) {
  const admin = await requireAdmin();
  const food = await database().foodItem.findFirst({ where: { id: foodId, ownerId: null, retiredAt: null }, select: { id: true } });
  if (!food) return;
  await database().$transaction([
    database().foodItem.update({ where: { id: food.id }, data: { retiredAt: new Date() } }),
    database().auditLog.create({ data: { actorId: admin.id, action: "admin.food_retired", resourceType: "FoodItem", resourceId: food.id } }),
  ]);
  revalidatePath("/admin");
  revalidatePath("/food-database");
}

export async function restoreCatalogFood(foodId: string) {
  const admin = await requireAdmin();
  const food = await database().foodItem.findFirst({ where: { id: foodId, ownerId: null, retiredAt: { not: null } }, select: { id: true } });
  if (!food) return;
  await database().$transaction([
    database().foodItem.update({ where: { id: food.id }, data: { retiredAt: null } }),
    database().auditLog.create({ data: { actorId: admin.id, action: "admin.food_restored", resourceType: "FoodItem", resourceId: food.id } }),
  ]);
  revalidatePath("/admin");
  revalidatePath("/food-database");
}

export async function createCatalogCategory(form: FormData) {
  const admin = await requireAdmin();
  const slug = String(form.get("slug") ?? "").trim().toLowerCase();
  const name = String(form.get("name") ?? "").trim();
  if (!/^[a-z0-9-]{2,80}$/.test(slug) || !name || name.length > 120) return;
  const prisma = database();
  await prisma.$transaction(async (tx) => {
    await tx.foodCategory.create({ data: { slug, name } });
    await tx.auditLog.create({ data: { actorId: admin.id, action: "admin.category_created", resourceType: "FoodCategory", resourceId: slug } });
  });
}

export async function createNutrientDefinition(form: FormData) {
  const admin = await requireAdmin();
  const code = String(form.get("code") ?? "").trim().toLowerCase();
  const name = String(form.get("name") ?? "").trim();
  const unit = String(form.get("unit") ?? "").trim();
  if (!/^[a-z0-9-]{2,60}$/.test(code) || !name || name.length > 120 || !unit || unit.length > 24) return;
  const prisma = database();
  await prisma.$transaction(async (tx) => {
    await tx.nutrient.create({ data: { code, name, unit } });
    await tx.auditLog.create({ data: { actorId: admin.id, action: "admin.nutrient_created", resourceType: "Nutrient", resourceId: code } });
  });
}

export async function updateCatalogFood(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const sourceUrl = String(form.get("sourceUrl") ?? "").trim();
  if (!id || !name || name.length > 180 || !/^https?:\/\//.test(sourceUrl)) return;
  const updated = await database().foodItem.updateMany({ where: { id, ownerId: null }, data: { name, sourceUrl } });
  if (updated.count) await database().auditLog.create({ data: { actorId: admin.id, action: "admin.food_updated", resourceType: "FoodItem", resourceId: id } });
  revalidatePath("/admin");
  revalidatePath("/food-database");
}

export async function saveCatalogNutrient(form: FormData) {
  const admin = await requireAdmin();
  const foodId = String(form.get("foodId") ?? "");
  const nutrientKey = String(form.get("nutrientId") ?? "");
  const per100g = Number(form.get("per100g"));
  if (!foodId || !nutrientKey || !Number.isFinite(per100g) || per100g < 0) return;
  const prisma = database();
  const [food, nutrient] = await Promise.all([prisma.foodItem.findFirst({ where: { id: foodId, ownerId: null }, select: { id: true } }), prisma.nutrient.findFirst({ where: { OR: [{ id: nutrientKey }, { code: nutrientKey }] }, select: { id: true } })]);
  if (!food || !nutrient) return;
  await database().$transaction([
    prisma.foodNutrient.upsert({ where: { foodId_nutrientId: { foodId, nutrientId: nutrient.id } }, create: { foodId, nutrientId: nutrient.id, per100g }, update: { per100g } }),
    prisma.auditLog.create({ data: { actorId: admin.id, action: "admin.food_nutrient_saved", resourceType: "FoodNutrient", resourceId: `${foodId}:${nutrient.id}` } }),
  ]);
  revalidatePath("/admin");
}

export async function saveCatalogServing(form: FormData) {
  const admin = await requireAdmin();
  const foodId = String(form.get("foodId") ?? "");
  const label = String(form.get("label") ?? "").trim();
  const unit = String(form.get("unit") ?? "").trim();
  const quantity = Number(form.get("quantity"));
  const grams = Number(form.get("grams"));
  if (!foodId || !label || !unit || label.length > 80 || unit.length > 24 || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(grams) || grams <= 0) return;
  const food = await database().foodItem.findFirst({ where: { id: foodId, ownerId: null }, select: { id: true } });
  if (!food) return;
  await database().$transaction([
    database().foodServing.upsert({ where: { foodId_label: { foodId, label } }, create: { foodId, label, unit, quantity, grams }, update: { unit, quantity, grams } }),
    database().auditLog.create({ data: { actorId: admin.id, action: "admin.food_serving_saved", resourceType: "FoodServing", resourceId: `${foodId}:${label}` } }),
  ]);
  revalidatePath("/admin");
}

export async function saveCatalogAlias(form: FormData) {
  const admin = await requireAdmin();
  const foodId = String(form.get("foodId") ?? "");
  const value = String(form.get("value") ?? "").trim();
  const language = String(form.get("language") ?? "").trim() || null;
  const normalized = value.toLocaleLowerCase("en");
  if (!foodId || !value || value.length > 180 || normalized.length > 180 || (language && language.length > 24)) return;
  const food = await database().foodItem.findFirst({ where: { id: foodId, ownerId: null }, select: { id: true, name: true } });
  if (!food || normalized === food.name.toLocaleLowerCase("en")) return;
  await database().$transaction([
    database().foodAlias.upsert({ where: { foodId_normalized: { foodId, normalized } }, create: { foodId, value, normalized, language }, update: { value, language } }),
    database().auditLog.create({ data: { actorId: admin.id, action: "admin.food_alias_saved", resourceType: "FoodAlias", resourceId: `${foodId}:${normalized}` } }),
  ]);
}

export async function removeCatalogAlias(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("aliasId") ?? "");
  if (!id) return;
  const alias = await database().foodAlias.findFirst({ where: { id, food: { ownerId: null } }, select: { id: true } });
  if (!alias) return;
  await database().$transaction([
    database().foodAlias.delete({ where: { id } }),
    database().auditLog.create({ data: { actorId: admin.id, action: "admin.food_alias_removed", resourceType: "FoodAlias", resourceId: id } }),
  ]);
}

export async function saveSharedRecipe(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("recipeId") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const servings = Number(form.get("servings"));
  const prepMinutes = Number(form.get("prepMinutes"));
  const cookingMinutes = Number(form.get("cookingMinutes"));
  const instructions = String(form.get("instructions") ?? "").trim() || null;
  if (!id || !name || name.length > 180 || !Number.isFinite(servings) || servings <= 0 || (prepMinutes && prepMinutes < 0) || (cookingMinutes && cookingMinutes < 0) || (instructions && instructions.length > 6000)) return;
  const changed = await database().recipe.updateMany({ where: { id, ownerId: null }, data: { name, servings, prepMinutes: Number.isFinite(prepMinutes) ? prepMinutes : null, cookingMinutes: Number.isFinite(cookingMinutes) ? cookingMinutes : null, instructions } });
  if (changed.count) await database().auditLog.create({ data: { actorId: admin.id, action: "admin.shared_recipe_saved", resourceType: "Recipe", resourceId: id } });
  revalidatePath("/admin"); revalidatePath("/recipes");
}

export async function createSharedRecipe(form: FormData) {
  const admin = await requireAdmin();
  const name = String(form.get("name") ?? "").trim();
  const servings = Number(form.get("servings"));
  if (!name || name.length > 180 || !Number.isFinite(servings) || servings <= 0) return;
  const recipe = await database().recipe.create({ data: { ownerId: null, name, servings }, select: { id: true } });
  await database().auditLog.create({ data: { actorId: admin.id, action: "admin.shared_recipe_created", resourceType: "Recipe", resourceId: recipe.id } });
  revalidatePath("/admin"); revalidatePath("/recipes");
}

export async function retireSharedRecipe(recipeId: string) {
  const admin = await requireAdmin();
  const changed = await database().recipe.updateMany({ where: { id: recipeId, ownerId: null, retiredAt: null }, data: { retiredAt: new Date() } });
  if (changed.count) await database().auditLog.create({ data: { actorId: admin.id, action: "admin.shared_recipe_retired", resourceType: "Recipe", resourceId: recipeId } });
  revalidatePath("/admin"); revalidatePath("/recipes"); revalidatePath("/food-diary");
}

export async function restoreSharedRecipe(recipeId: string) {
  const admin = await requireAdmin();
  const changed = await database().recipe.updateMany({ where: { id: recipeId, ownerId: null, retiredAt: { not: null } }, data: { retiredAt: null } });
  if (changed.count) await database().auditLog.create({ data: { actorId: admin.id, action: "admin.shared_recipe_restored", resourceType: "Recipe", resourceId: recipeId } });
  revalidatePath("/admin"); revalidatePath("/recipes"); revalidatePath("/food-diary");
}

export async function saveSharedRecipeIngredient(form: FormData) {
  const admin = await requireAdmin();
  const recipeId = String(form.get("recipeId") ?? "");
  const foodUnit = String(form.get("foodUnit") ?? "");
  const [foodId, selectedUnit] = foodUnit.split("::");
  const quantity = Number(form.get("quantity"));
  const unit = (selectedUnit || String(form.get("unit") ?? "")).trim();
  if (!recipeId || !foodId || !Number.isFinite(quantity) || quantity <= 0 || !unit || unit.length > 24) return;
  const prisma = database();
  const recipe = await prisma.recipe.findFirst({ where: { id: recipeId, ownerId: null }, select: { id: true } });
  const food = await prisma.foodItem.findFirst({ where: { id: foodId, ownerId: null, retiredAt: null }, select: { id: true, name: true, servings: true } });
  if (!recipe || !food) return;
  const serving = food.servings.find((item) => item.label.toLowerCase() === unit.toLowerCase());
  if (!serving) return;
  const grams = quantity * Number(serving.grams) / Number(serving.quantity);
  const position = (await prisma.recipeIngredient.aggregate({ where: { recipeId }, _max: { position: true } }))._max.position ?? -1;
  await prisma.$transaction([prisma.recipeIngredient.create({ data: { recipeId, foodId: food.id, foodName: food.name, quantity, unit: serving.label.slice(0, 24), grams, position: position + 1 } }), prisma.auditLog.create({ data: { actorId: admin.id, action: "admin.shared_recipe_ingredient_saved", resourceType: "RecipeIngredient", resourceId: recipeId } })]);
  revalidatePath("/admin"); revalidatePath("/recipes");
}

export async function removeSharedRecipeIngredient(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("ingredientId") ?? "");
  const ingredient = await database().recipeIngredient.findFirst({ where: { id, recipe: { ownerId: null } }, select: { id: true, recipeId: true } });
  if (!ingredient) return;
  await database().$transaction([database().recipeIngredient.delete({ where: { id } }), database().auditLog.create({ data: { actorId: admin.id, action: "admin.shared_recipe_ingredient_removed", resourceType: "RecipeIngredient", resourceId: id } })]);
  revalidatePath("/admin"); revalidatePath("/recipes");
}


export async function importCatalogFile(_previous: { message: string }, form: FormData) {
  const admin = await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size > 5_000_000) return { message: "Choose a JSON or CSV file smaller than 5 MB." };
  try {
    const document = await validateImportDocument(database(), parseImportText(await file.text(), file.name));
    if (form.get("dryRun") === "on") return { message: `Dry run passed: ${document.foods.length} food records validated.` };
    const count = await applyImport(database(), document, admin.id);
    revalidatePath("/admin");
    revalidatePath("/food-database");
    return { message: `Imported ${count} verified food records.` };
  } catch (error) {
    return { message: error instanceof Error ? error.message : "Import validation failed." };
  }
}
