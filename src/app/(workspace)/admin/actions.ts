"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { database } from "@/lib/db";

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
