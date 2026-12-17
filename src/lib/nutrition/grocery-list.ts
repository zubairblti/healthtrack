import "server-only";

import { database } from "@/lib/db";

export async function generateGroceryList(userId: string, planId: string) {
  const prisma = database();
  const plan = await prisma.dietPlan.findFirst({
    where: { id: planId, userId },
    include: { days: { include: { meals: { include: { items: { include: { food: { select: { category: { select: { name: true } } } } } } } } } } },
  });
  if (!plan) return null;
  const grouped = new Map<string, { foodId: string | null; name: string; category: string | null; quantity: number; unit: string }>();
  for (const day of plan.days) for (const meal of day.meals) for (const item of meal.items) {
    const key = `${item.foodId ?? `recipe:${item.recipeId ?? item.itemName}`}|${item.unit}`;
    const current = grouped.get(key) ?? { foodId: item.foodId, name: item.itemName, category: item.food?.category?.name ?? null, quantity: 0, unit: item.unit };
    current.quantity += item.quantity.toNumber();
    grouped.set(key, current);
  }
  return prisma.groceryList.create({ data: {
    userId, planId, title: `${plan.title} grocery list`, startsOn: plan.startsOn,
    endsOn: plan.days.at(-1)?.day ?? plan.startsOn,
    items: { create: [...grouped.values()].map((item) => ({ ...item, quantity: item.quantity.toFixed(4) })) },
  }, include: { items: true } });
}
