import type { Prisma } from "@/generated/prisma/client";

export function visibleFoods(userId: string): Prisma.FoodItemWhereInput {
  return { retiredAt: null, OR: [{ ownerId: null }, { ownerId: userId }] };
}
