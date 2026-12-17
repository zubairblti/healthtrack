"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { servingGrams } from "@/lib/food/nutrition";
import { visibleFoods } from "@/lib/food/visibility";

const quantity = z.string().regex(/^\d{1,6}(?:\.\d{1,4})?$/).refine((value) => Number(value) > 0);
const minutes = z.string().regex(/^\d{0,4}$/).transform((value) => value === "" ? null : Number(value));
const metadata = z.object({
  name: z.string().trim().min(2).max(180),
  servings: quantity.refine((value) => Number(value) <= 10000 && /^\d+(?:\.\d{1,2})?$/.test(value)),
  prepMinutes: minutes,
  cookingMinutes: minutes,
  cookedGrams: z.union([z.literal(""), quantity]).transform((value) => value || null),
  instructions: z.string().trim().max(6000).transform((value) => value || null),
});
const ingredient = z.object({
  foodId: z.string().min(1).max(32),
  quantity,
  unit: z.string().min(1).max(40),
});

export async function saveRecipe(recipeId: string | null, _previous: { message: string }, form: FormData) {
  const user = await requireUser();
  const fields = metadata.safeParse(Object.fromEntries(form));
  const foods = form.getAll("foodId");
  const quantities = form.getAll("quantity");
  const units = form.getAll("unit");
  const rows = z.array(ingredient).min(1).max(30).safeParse(
    foods.map((foodId, index) => ({ foodId, quantity: quantities[index], unit: units[index] })),
  );
  if (!fields.success || !rows.success) return { message: "Check the recipe name, servings and each ingredient quantity." };

  const id = await database().$transaction(async (tx) => {
    const items = await tx.foodItem.findMany({
      where: { ...visibleFoods(user.id), id: { in: rows.data.map(({ foodId }) => foodId) } },
      select: { id: true, name: true, servings: true },
    });
    const byId = new Map(items.map((item) => [item.id, item]));
    const ingredients = [];
    for (const [position, row] of rows.data.entries()) {
      const item = byId.get(row.foodId);
      if (!item) return null;
      const measure = item.servings.find(({ id }) => id === row.unit);
      const grams = servingGrams(row.quantity, row.unit, measure ? {
        grams: measure.grams.toString(), quantity: measure.quantity.toString(),
      } : undefined);
      if (!grams || grams.lte(0) || grams.gt(100_000)) return null;
      ingredients.push({
        foodId: item.id, foodName: item.name, quantity: row.quantity,
        unit: measure?.label.slice(0, 24) ?? row.unit, grams: grams.toFixed(4), position,
      });
    }

    if (!recipeId) {
      const created = await tx.recipe.create({
        data: { ...fields.data, ownerId: user.id, ingredients: { createMany: { data: ingredients } } },
        select: { id: true },
      });
      return created.id;
    }
    const changed = await tx.recipe.updateMany({ where: { id: recipeId, ownerId: user.id }, data: fields.data });
    if (!changed.count) return null;
    await tx.recipeIngredient.deleteMany({ where: { recipeId, recipe: { ownerId: user.id } } });
    await tx.recipeIngredient.createMany({ data: ingredients.map((item) => ({ ...item, recipeId })) });
    return recipeId;
  });
  if (!id) return { message: "An ingredient is unavailable or does not have the selected serving weight." };
  redirect(`/recipes/${id}`);
}

export async function deleteRecipe(recipeId: string) {
  const user = await requireUser();
  await database().recipe.deleteMany({ where: { id: recipeId, ownerId: user.id } });
  redirect("/recipes");
}
