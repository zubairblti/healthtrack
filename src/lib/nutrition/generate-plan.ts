import "server-only";

import { database } from "@/lib/db";
import { visibleFoods } from "@/lib/food/visibility";
import { profileEstimates } from "@/lib/health/profile-estimates";
import { calculationVersion } from "@/lib/health/calculations";
import { nutritionRuleVersion } from "./adult-rules";
import { planMeals, type PlanningFood } from "./meal-planning";
import { eligibleNutritionTargets } from "./targets";

const groups: Record<string, PlanningFood["group"]> = {
  grains: "starch", legumes: "protein", eggs: "protein", meat: "protein", seafood: "protein", dairy: "protein",
  vegetables: "side", fruit: "side", "nuts-and-seeds": "side",
};

const mealNames: Record<number, string[]> = {
  1: ["Meal"], 2: ["Breakfast", "Dinner"], 3: ["Breakfast", "Lunch", "Dinner"],
  4: ["Breakfast", "Lunch", "Snack", "Dinner"],
  5: ["Breakfast", "Morning snack", "Lunch", "Afternoon snack", "Dinner"],
  6: ["Breakfast", "Morning snack", "Lunch", "Afternoon snack", "Dinner", "Evening meal"],
};

export async function generateDietPlan(userId: string, days: 1 | 7): Promise<{ id: string } | { error: string }> {
  const prisma = database();
  const [report, account] = await Promise.all([
    profileEstimates(userId),
    prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        preferences: true,
        allergies: { select: { id: true }, take: 1 },
        reports: { where: { results: { some: { status: "VERIFIED", numericValue: { not: null } } } }, orderBy: { reportDate: "desc" }, take: 5, select: { reportDate: true, results: { where: { status: "VERIFIED", numericValue: { not: null } }, select: { numericValue: true, unit: true, definition: { select: { code: true, name: true } } } } } },
      },
    }),
  ]);
  const current = eligibleNutritionTargets(report);
  if (!current) return { error: "Complete an eligible health profile before generating a diet plan." } as const;
  if (account.allergies.length) {
    return { error: "Automatic meal planning is unavailable when allergies or intolerances are recorded and safe ingredient data has not been verified." } as const;
  }
  const preference = account.preferences;
  const verifiedLabContext = account.reports.flatMap((report) => report.results.map((result) => result.definition ? ({ code: result.definition.code, name: result.definition.name, value: result.numericValue?.toNumber() ?? null, unit: result.unit, reportDate: report.reportDate.toISOString().slice(0, 10) }) : null)).filter((value): value is NonNullable<typeof value> => value !== null);
  const mealsPerDay = preference?.mealsPerDay ?? 3;

  const foods = await prisma.foodItem.findMany({
    where: { ...visibleFoods(userId), category: { slug: { in: Object.keys(groups) } } },
    include: {
      category: true,
      nutrients: { include: { nutrient: { select: { code: true } } } },
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    take: 100,
  });
  const disliked = Array.isArray(preference?.dislikedFoods)
    ? preference.dislikedFoods.flatMap((value) => typeof value === "string" ? [value.toLowerCase()] : []) : [];
  const eligible = foods.flatMap((food): PlanningFood[] => {
    const tags = Array.isArray(food.dietaryTags) ? food.dietaryTags : [];
    if (preference?.halal && !tags.includes("halal")) return [];
    if (["vegan", "vegetarian"].some((type) => preference?.dietPattern === type && !tags.includes(type))) return [];
    if (disliked.some((name) => food.name.toLowerCase().includes(name))) return [];
    const group = food.category ? groups[food.category.slug] : undefined;
    if (!group) return [];
    const nutrientsPer100g = Object.fromEntries(food.nutrients.map(({ nutrient, per100g }) => [nutrient.code, per100g.toNumber()]));
    if (["energy", "protein", "carbohydrate", "fat"].some((code) => nutrientsPer100g[code] === undefined)) return [];
    return [{ id: food.id, name: food.name, group, nutrientsPer100g }];
  });
  const plan = planMeals(eligible, current, days, mealsPerDay);
  if (!plan.days) return { error: plan.error };

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: preference?.timeZone ?? "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts();
  const date = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const startsOn = new Date(`${date.year}-${date.month}-${date.day}T00:00:00Z`);
  const saved = await prisma.dietPlan.create({
    data: {
      title: days === 1 ? "One-day food plan" : "Seven-day food plan", userId, startsOn,
      calculationVersion, ruleVersion: nutritionRuleVersion,
      constraints: { targets: current, dailyGaps: plan.days.map((day) => day.gaps), verifiedLabContext },
      days: { create: plan.days.map((day, offset) => ({
        day: new Date(startsOn.getTime() + offset * 86_400_000),
        meals: { create: day.meals.map((meal, position) => ({
          name: mealNames[mealsPerDay][position], position,
          items: { create: meal.items.map((item, index) => ({
            foodId: item.foodId, itemName: item.name, quantity: item.grams, unit: "g", grams: item.grams,
            nutrientSnapshot: item.nutrients,
            explanation: "Selected using the profile's meal constraints, daily nutrient targets and variety score.",
            position: index,
          })) },
        })) },
      })) },
    },
    select: { id: true },
  });
  return { id: saved.id } as const;
}
