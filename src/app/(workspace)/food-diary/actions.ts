"use server";

import Decimal from "decimal.js";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { ingredientTotals, servingGrams } from "@/lib/food/nutrition";
import { scaleSnapshot } from "@/lib/food/diary-values";
import { visibleFoods } from "@/lib/food/visibility";
import { rebuildDailyNutritionSummary } from "@/lib/nutrition/consumption-summary";

const date = z.iso.date();
const quantity = z.string().regex(/^\d{1,6}(?:\.\d{1,4})?$/).refine((value) => Number(value) > 0);
const source = z.string().max(40).regex(/^[fr]-[a-z0-9]+$/);
const invalid = { message: "Enter a valid quantity for a food or recipe you can access." };

export async function logConsumption(_previous: { message: string }, form: FormData) {
  const user = await requireUser();
  const input = z.object({
    date, quantity, source, unit: z.string().max(40), meal: z.string().trim().max(80),
  }).safeParse(Object.fromEntries(form));
  if (!input.success) return invalid;
  const values = input.data;
  const [kind, id] = values.source.split("-");
  const prisma = database();
  const logged = await prisma.$transaction(async (tx) => {
    const common = { quantity: values.quantity, meal: values.meal || null, consumedAt: new Date(values.date) };
    const day = new Date(values.date);
    const key = { userId_date: { userId: user.id, date: day } };
    if (kind === "f") {
      const food = await tx.foodItem.findFirst({
        where: { ...visibleFoods(user.id), id },
        include: { servings: true, nutrients: { include: { nutrient: { select: { code: true } } } } },
      });
      if (!food) return false;
      const measure = food.servings.find((item) => item.id === values.unit);
      const grams = servingGrams(values.quantity, values.unit, measure && {
        grams: measure.grams.toString(), quantity: measure.quantity.toString(),
      });
      if (!grams || grams.toDecimalPlaces(4).lte(0) || grams.gt(100_000)) return false;
      const log = await tx.foodLog.upsert({ where: key, create: { userId: user.id, date: day }, update: {} });
      const amounts = Object.fromEntries(food.nutrients.map(({ nutrient, per100g }) => [nutrient.code, per100g.toNumber()]));
      await tx.foodLogItem.create({
        data: { ...common, logId: log.id, foodId: food.id, itemName: food.name, grams: grams.toFixed(4),
          unit: measure?.label.slice(0, 24) ?? values.unit, nutrientSnapshot: scaleSnapshot(amounts, grams.div(100)) },
      });
      return true;
    }

    if (values.unit !== "serving" || Number(values.quantity) > 100) return false;
    const recipe = await tx.recipe.findFirst({
      where: { id, OR: [{ ownerId: user.id }, { ownerId: null }] },
      include: { ingredients: { include: { food: { include: { nutrients: { include: { nutrient: { select: { code: true } } } } } } } } },
    });
    if (!recipe) return false;
    const totals = ingredientTotals(recipe.ingredients.map(({ grams, food }) => ({
      grams: grams.toString(),
      nutrients: (food && (food.ownerId === null || food.ownerId === user.id) ? food.nutrients : [])
        .map(({ nutrient, per100g }) => ({ code: nutrient.code, per100g: per100g.toString() })),
    })));
    const ratio = new Decimal(values.quantity).div(recipe.servings.toString());
    const grams = recipe.cookedGrams ? ratio.times(recipe.cookedGrams.toString()) : null;
    if (grams?.gt(100_000)) return false;
    const snapshot = Object.fromEntries([...totals].flatMap(([code, value]) => value.measuredItems === recipe.ingredients.length
      ? [[code, value.known.times(ratio).toDecimalPlaces(6).toNumber()]] : []));
    const log = await tx.foodLog.upsert({ where: key, create: { userId: user.id, date: day }, update: {} });
    await tx.foodLogItem.create({
      data: { ...common, logId: log.id, recipeId: recipe.id, itemName: recipe.name, unit: "serving", nutrientSnapshot: snapshot,
        grams: grams?.toFixed(4) ?? null },
    });
    return true;
  });
  if (!logged) return invalid;
  await rebuildDailyNutritionSummary(user.id, new Date(values.date));
  redirect(`/food-diary?date=${values.date}`);
}

export async function markPlannedConsumed(itemId: string) {
  const user = await requireUser();
  const saved = await database().$transaction(async (tx) => {
    const item = await tx.dietMealItem.findFirst({
      where: { id: itemId, meal: { day: { plan: { userId: user.id, status: "ACTIVE" } } } },
      include: { meal: { include: { day: true } } },
    });
    if (!item) return null;
    const date = item.meal.day.day;
    const log = await tx.foodLog.upsert({
      where: { userId_date: { userId: user.id, date } },
      create: { userId: user.id, date },
      update: {},
    });
    await tx.foodLogItem.createMany({
      data: [{
        logId: log.id, plannedItemId: item.id, foodId: item.foodId, recipeId: item.recipeId,
        itemName: item.itemName, meal: item.meal.name, consumedAt: date, quantity: item.quantity, unit: item.unit,
        grams: item.grams, nutrientSnapshot: scaleSnapshot(item.nutrientSnapshot, 1),
      }],
      skipDuplicates: true,
    });
    return date;
  });
  if (saved) await rebuildDailyNutritionSummary(user.id, saved);
  redirect(saved ? `/food-diary?date=${saved.toISOString().slice(0, 10)}` : "/food-diary");
}

export async function editQuantity(logItemId: string, _previous: { message: string }, form: FormData) {
  const user = await requireUser();
  const parsed = quantity.safeParse(form.get("quantity"));
  if (!parsed.success) return { message: "Enter a quantity greater than zero." };

  const day = await database().$transaction(async (tx) => {
    const row = await tx.foodLogItem.findFirst({
      where: { id: logItemId, log: { userId: user.id } }, include: { log: { select: { date: true } } },
    });
    if (!row || row.quantity.lte(0)) return null;
    const factor = new Decimal(parsed.data).div(row.quantity.toString());
    const grams = row.grams ? factor.times(row.grams.toString()).toFixed(4) : null;
    if (grams && Number(grams) > 100_000) return null;
    const changed = await tx.foodLogItem.updateMany({
      where: { id: row.id, updatedAt: row.updatedAt, log: { userId: user.id } },
      data: { quantity: parsed.data, grams, nutrientSnapshot: scaleSnapshot(row.nutrientSnapshot, factor) },
    });
    return changed.count ? row.log.date : null;
  });
  if (!day) return { message: "The entry could not be updated." };
  await rebuildDailyNutritionSummary(user.id, day);
  redirect(`/food-diary?date=${day.toISOString().slice(0, 10)}`);
}

export async function removeConsumption(logItemId: string, returnDate: string) {
  const user = await requireUser();
  await database().foodLogItem.deleteMany({ where: { id: logItemId, log: { userId: user.id } } });
  if (date.safeParse(returnDate).success) await rebuildDailyNutritionSummary(user.id, new Date(returnDate));
  redirect(date.safeParse(returnDate).success ? `/food-diary?date=${returnDate}` : "/food-diary");
}
