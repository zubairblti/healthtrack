"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { generateDietPlan } from "@/lib/nutrition/generate-plan";
import { visibleFoods } from "@/lib/food/visibility";
import { scaleSnapshot } from "@/lib/food/diary-values";
import { chooseRegeneration } from "@/lib/nutrition/regeneration";

export async function generatePlan(_previous: { message: string }, form: FormData): Promise<{ message: string }> {
  const user = await requireUser();
  const days = form.get("days");
  if (days !== "1" && days !== "7") return { message: "Choose a one-day or seven-day plan." };
  const result = await generateDietPlan(user.id, days === "1" ? 1 : 7);
  if ("error" in result) return { message: result.error };
  redirect(`/diet-planner/${result.id}`);
}

export async function archivePlan(planId: string) {
  const user = await requireUser();
  await database().dietPlan.updateMany({ where: { id: planId, userId: user.id }, data: { status: "ARCHIVED" } });
  redirect("/diet-planner");
}

export async function adjustPlanPortion(itemId: string, form: FormData) {
  const user = await requireUser();
  const quantity = Number(form.get("quantity"));
  if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 10000) return;
  const prisma = database();
  const item = await prisma.dietMealItem.findFirst({ where: { id: itemId, meal: { day: { plan: { userId: user.id, status: "ACTIVE" } } } }, select: { id: true, quantity: true, nutrientSnapshot: true } });
  if (!item) return;
  const factor = quantity / item.quantity.toNumber();
  await prisma.dietMealItem.update({ where: { id: item.id }, data: { quantity: quantity.toFixed(4), grams: quantity.toFixed(4), nutrientSnapshot: scaleSnapshot(item.nutrientSnapshot, factor), explanation: "Portion adjusted by the user; nutrient values are scaled from the recorded source snapshot." } });
  redirect(`/diet-planner/${form.get("planId") ?? ""}`);
}

export async function substitutePlanFood(itemId: string, form: FormData) {
  const user = await requireUser();
  const foodId = String(form.get("foodId") ?? "");
  const prisma = database();
  const allergy = await prisma.allergy.findMany({ where: { userId: user.id }, select: { name: true } });
  const item = await prisma.dietMealItem.findFirst({ where: { id: itemId, meal: { day: { plan: { userId: user.id, status: "ACTIVE" } } } }, select: { id: true, grams: true, meal: { select: { day: { select: { planId: true } } } } } });
  const food = await prisma.foodItem.findFirst({ where: { ...visibleFoods(user.id), id: foodId }, include: { nutrients: { include: { nutrient: { select: { code: true } } } } } });
  if (!item || !food || !item.grams) return;
  const forbidden = allergy.map(({ name }) => name.toLowerCase());
  const allergenTags = Array.isArray(food.allergenTags) ? food.allergenTags.filter((tag): tag is string => typeof tag === "string").map((tag) => tag.toLowerCase()) : [];
  if (forbidden.length && (!allergenTags.length || forbidden.some((name) => allergenTags.some((tag) => name.includes(tag) || tag.includes(name))))) return;
  const snapshot = Object.fromEntries(food.nutrients.map(({ nutrient, per100g }) => [nutrient.code, per100g.toNumber() * item.grams!.toNumber() / 100]));
  await prisma.dietMealItem.update({ where: { id: item.id }, data: { foodId: food.id, recipeId: null, itemName: food.name, nutrientSnapshot: snapshot, explanation: "User-selected substitute from the verified accessible food catalog." } });
  redirect(`/diet-planner/${item.meal.day.planId}`);
}

export async function toggleMealLock(mealId: string, planId: string, locked: boolean) {
  const user = await requireUser();
  await database().dietMeal.updateMany({ where: { id: mealId, day: { plan: { id: planId, userId: user.id, status: "ACTIVE" } } }, data: { locked } });
  redirect(`/diet-planner/${planId}`);
}

export async function duplicatePlan(planId: string) {
  const user = await requireUser();
  const prisma = database();
  const source = await prisma.dietPlan.findFirst({ where: { id: planId, userId: user.id }, include: { days: { include: { meals: { include: { items: true } } } } } });
  if (!source) return;
  const copy = await prisma.dietPlan.create({ data: {
    userId: user.id, title: `${source.title} copy`, startsOn: source.startsOn, status: "ACTIVE",
    nutritionTargetId: source.nutritionTargetId, calculationVersion: source.calculationVersion,
    ruleVersion: source.ruleVersion, constraints: JSON.parse(JSON.stringify(source.constraints)),
    days: { create: source.days.map((day) => ({
      day: day.day,
      meals: { create: day.meals.map((meal) => ({
        name: meal.name, timeMinutes: meal.timeMinutes, position: meal.position, locked: false,
        items: { create: meal.items.map((item) => ({
          foodId: item.foodId ?? undefined, recipeId: item.recipeId ?? undefined, itemName: item.itemName, quantity: item.quantity,
          unit: item.unit, grams: item.grams ?? undefined,
          nutrientSnapshot: JSON.parse(JSON.stringify(item.nutrientSnapshot)), explanation: "Duplicated from a user-owned plan.", position: item.position,
        })) },
      })) },
    })) },
  }, select: { id: true } });
  redirect(`/diet-planner/${copy.id}`);
}

async function regenerateMealInternal(mealId: string, planId: string) {
  const user = await requireUser();
  const allergy = await database().user.findUnique({ where: { id: user.id }, select: { allergies: { select: { name: true } } } });
  const prisma = database();
  const meal = await prisma.dietMeal.findFirst({ where: { id: mealId, day: { plan: { id: planId, userId: user.id, status: "ACTIVE" } } }, include: { items: { orderBy: { position: "asc" } }, day: { include: { plan: true } } } });
  if (!meal || meal.locked || !meal.items.length) return;
  const current = meal.items[0];
  const forbidden = allergy?.allergies.map(({ name }) => name.toLowerCase()) ?? [];
  const foods = await prisma.foodItem.findMany({ where: { ...visibleFoods(user.id) }, include: { nutrients: { include: { nutrient: { select: { code: true } } } } }, take: 200 });
  const candidates = foods.flatMap((food) => {
    const allergenTags = Array.isArray(food.allergenTags) ? food.allergenTags.filter((tag): tag is string => typeof tag === "string").map((tag) => tag.toLowerCase()) : null;
    if (forbidden.length && (!allergenTags || allergenTags.length === 0 || forbidden.some((name) => allergenTags.some((tag) => name.includes(tag) || tag.includes(name))))) return [];
    const nutrients = Object.fromEntries(food.nutrients.map(({ nutrient, per100g }) => [nutrient.code, per100g.toNumber()]));
    return nutrients.energy === undefined ? [] : [{ id: food.id, name: food.name, group: "side" as const, nutrientsPer100g: nutrients }];
  });
  const replacement = chooseRegeneration([{ foodId: current.foodId ?? "", name: current.itemName, grams: current.grams?.toNumber() ?? current.quantity.toNumber(), nutrients: {} }], candidates);
  if (!replacement) return;
  await prisma.dietMealItem.update({ where: { id: current.id }, data: { foodId: replacement.foodId, recipeId: null, itemName: replacement.name, nutrientSnapshot: replacement.nutrients, explanation: "Regenerated from the verified accessible catalog; locked meals are never changed." } });
}

export async function regenerateMeal(mealId: string, planId: string) {
  await regenerateMealInternal(mealId, planId);
  redirect(`/diet-planner/${planId}`);
}

export async function regenerateDay(dayId: string, planId: string) {
  const user = await requireUser();
  const meals = await database().dietMeal.findMany({ where: { dayId, day: { plan: { id: planId, userId: user.id, status: "ACTIVE" } } }, select: { id: true, locked: true } });
  for (const meal of meals) if (!meal.locked) await regenerateMealInternal(meal.id, planId);
  redirect(`/diet-planner/${planId}`);
}
