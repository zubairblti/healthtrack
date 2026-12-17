"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { saveNutritionTargets } from "@/lib/nutrition/targets";

export async function saveTargets() {
  const user = await requireUser();
  try {
    if (!(await saveNutritionTargets(user.id))) return { message: "Nutrition targets are unavailable for the current profile." };
    revalidatePath("/nutrition-targets");
    return { message: "Nutrition targets saved." };
  } catch {
    return { message: "Targets could not be saved. Try again." };
  }
}
