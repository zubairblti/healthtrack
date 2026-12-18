type Group = "starch" | "protein" | "side";
export type PlanningFood = {
  id: string;
  name: string;
  group: Group;
  nutrientsPer100g: Record<string, number>;
};

type Target = { code: string; target: number; limit: number | null };
type Portion = {
  foodId: string;
  name: string;
  grams: number;
  nutrients: Record<string, number>;
};
type Meal = { items: Portion[]; nutrients: Record<string, number> };

export function nutrientGapScore(totals: Record<string, number>, targets: Target[]) {
  return targets.map(({ code, target }) => {
    const known = totals[code];
    return {
      code,
      target,
      known: known ?? null,
      coverage: known === undefined || target <= 0 ? null : known / target,
      deficit: known === undefined ? null : Math.max(0, target - known),
    };
  });
}

function accumulate(totals: Record<string, number>, addition: Record<string, number>) {
  for (const [code, amount] of Object.entries(addition)) totals[code] = (totals[code] ?? 0) + amount;
}

function portion(food: PlanningFood, grams: number): Portion {
  return {
    foodId: food.id, name: food.name, grams,
    nutrients: Object.fromEntries(Object.entries(food.nutrientsPer100g).map(([code, amount]) => [code, amount * grams / 100])),
  };
}

function compositions(foods: PlanningFood[], limits: Target[]) {
  const eligible = foods.filter((food) => limits.every(({ code }) => food.nutrientsPer100g[code] !== undefined));
  const parts = (group: Group) => eligible.filter((food) => food.group === group).slice(0, 8)
    .flatMap((food) => [75, 125, 175].map((grams) => portion(food, grams)));
  const protein = parts("protein");
  const sides = parts("side");
  const meals: Meal[] = [];
  for (const starch of parts("starch")) {
    for (const main of protein) {
      for (const side of sides) {
        const items = [starch, main, side];
        const nutrients: Record<string, number> = {};
        for (const item of items) accumulate(nutrients, item.nutrients);
        if (limits.some(({ code, limit }) => nutrients[code] > (limit ?? Infinity))) continue;
        meals.push({ items, nutrients });
      }
    }
  }
  return meals;
}

function mealScore(
  meal: Meal,
  targets: Target[],
  mealsRemaining: number,
  intake: Record<string, number>,
  frequency: Map<string, number>,
) {
  const nutrition = targets.reduce((score, { code, target }) => {
    const expected = Math.max(0, target - (intake[code] ?? 0)) / mealsRemaining;
    const actual = meal.nutrients[code] ?? 0;
    const weight = code === "energy" ? 4 : code === "protein" ? 2 : 1;
    return score + weight * ((actual - expected) / Math.max(0.0001, target / mealsRemaining)) ** 2;
  }, 0);
  const repeats = meal.items.reduce((score, item) => score + (frequency.get(item.foodId) ?? 0), 0);
  return nutrition + repeats * 0.035;
}

export function planMeals(foods: PlanningFood[], targets: Target[], days: number, mealsPerDay: number) {
  if (!Number.isInteger(days) || days < 1 || days > 7 || !Number.isInteger(mealsPerDay) || mealsPerDay < 1 || mealsPerDay > 6) {
    return { error: "Choose one to seven days and one to six meals per day." } as const;
  }
  const limits = targets.filter(({ limit }) => limit !== null);
  const choices = compositions(foods, limits);
  if (!choices.length) {
    return { error: "There are too few eligible foods with the serving and nutrient data required by your constraints." } as const;
  }

  const frequency = new Map<string, number>();
  const energy = targets.find(({ code }) => code === "energy")?.target;
  const minimumEnergy = energy ? Math.max(1500, energy * 0.85) : 0;
  const maximumEnergy = energy ? energy * 1.15 : Infinity;
  const largestMeal = choices.reduce((largest, item) => Math.max(largest, item.nutrients.energy ?? 0), 0);
  const smallestMeal = choices.reduce((smallest, item) => Math.min(smallest, item.nutrients.energy ?? 0), Infinity);
  const result = [];
  for (let day = 0; day < days; day++) {
    const meals: Meal[] = [];
    const totals: Record<string, number> = {};
    for (let index = 0; index < mealsPerDay; index++) {
      let best: Meal | undefined;
      let lowest = Infinity;
      for (const meal of choices) {
        const remaining = mealsPerDay - index - 1;
        const energyAfterMeal = (totals.energy ?? 0) + (meal.nutrients.energy ?? 0);
        if (energyAfterMeal + largestMeal * remaining < minimumEnergy ||
          energyAfterMeal + smallestMeal * remaining > maximumEnergy) continue;
        if (limits.some(({ code, limit }) => (totals[code] ?? 0) + meal.nutrients[code] > (limit ?? Infinity))) continue;
        const score = mealScore(meal, targets, mealsPerDay - index, totals, frequency);
        if (score < lowest) { best = meal; lowest = score; }
      }
      if (!best) return { error: `No eligible combination fits day ${day + 1}, meal ${index + 1} under the energy and nutrient limits.` } as const;
      meals.push(best);
      accumulate(totals, best.nutrients);
      for (const { foodId } of best.items) frequency.set(foodId, (frequency.get(foodId) ?? 0) + 1);
    }
    if ((totals.energy ?? 0) < minimumEnergy || (totals.energy ?? 0) > maximumEnergy) {
      return { error: `Day ${day + 1} could not meet the energy guardrails without relaxing other constraints.` } as const;
    }
    result.push({
      meals,
      totals,
      gaps: nutrientGapScore(totals, targets).filter(({ coverage }) => coverage !== null && coverage < 0.9),
    });
  }
  return { days: result } as const;
}
