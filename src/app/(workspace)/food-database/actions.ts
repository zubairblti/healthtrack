"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";

const amount = z.string().trim().regex(/^(?:\d{1,7}(?:\.\d{1,5})?)?$/).transform((value) => value || null);
const input = z.object({
  name: z.string().trim().min(2).max(180),
  categoryId: z.string().min(1).max(32),
  servingGrams: amount.refine((value) => value === null || (Number(value) > 0 && Number(value) <= 10_000)),
  diet: z.enum(["", "vegetarian", "vegan"]),
});
type State = { message: string };

export async function saveFood(foodId: string | null, _previous: State, form: FormData): Promise<State> {
  const user = await requireUser();
  const parsed = input.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: "Enter a name, category and a serving weight greater than zero if available." };

  const id = await database().$transaction(async (tx) => {
    const category = await tx.foodCategory.findUnique({ where: { id: parsed.data.categoryId }, select: { id: true } });
    if (!category) return null;
    const allowed = await tx.nutrient.findMany({ select: { id: true, code: true } });
    const values = z.array(amount).safeParse(allowed.map(({ code }) => form.get(`nutrient:${code}`) ?? ""));
    if (!values.success) return null;

    const dietaryTags = parsed.data.diet === "vegan" ? ["vegetarian", "vegan"]
      : parsed.data.diet === "vegetarian" ? ["vegetarian"] : [];
    if (form.get("halal") === "on") dietaryTags.push("halal");
    const data = { name: parsed.data.name, categoryId: category.id, dietaryTags };
    let itemId: string;
    if (foodId) {
      const result = await tx.foodItem.updateMany({ where: { id: foodId, ownerId: user.id, retiredAt: null }, data });
      if (!result.count) return null;
      itemId = foodId;
    } else {
      const item = await tx.foodItem.create({ data: { ...data, ownerId: user.id }, select: { id: true } });
      itemId = item.id;
    }

    await tx.foodNutrient.deleteMany({ where: { foodId: itemId } });
    await tx.foodNutrient.createMany({
      data: allowed.flatMap(({ id: nutrientId }, index) => {
        const per100g = values.data[index];
        return per100g === null ? [] : [{ foodId: itemId, nutrientId, per100g }];
      }),
    });
    const label = "Custom serving";
    if (parsed.data.servingGrams) {
      const grams = parsed.data.servingGrams;
      await tx.foodServing.upsert({
        where: { foodId_label: { foodId: itemId, label } },
        create: { foodId: itemId, label, unit: "serving", quantity: 1, grams },
        update: { grams },
      });
    } else {
      await tx.foodServing.deleteMany({ where: { foodId: itemId, label } });
    }
    return itemId;
  });
  if (!id) return { message: "Check the nutrient values or availability of this food." };
  redirect(`/food-database/${id}`);
}

export async function retireFood(foodId: string) {
  const user = await requireUser();
  await database().foodItem.updateMany({
    where: { id: foodId, ownerId: user.id, retiredAt: null }, data: { retiredAt: new Date() },
  });
  redirect("/food-database");
}

