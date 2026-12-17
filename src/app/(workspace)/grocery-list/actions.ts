"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { generateGroceryList } from "@/lib/nutrition/grocery-list";

export async function createGroceryList(planId: string) {
  const user = await requireUser();
  const list = await generateGroceryList(user.id, planId);
  redirect(list ? `/grocery-list/${list.id}` : "/grocery-list");
}

export async function toggleGroceryItem(itemId: string, purchased: boolean) {
  const user = await requireUser();
  await database().groceryListItem.updateMany({ where: { id: itemId, list: { userId: user.id } }, data: { purchased } });
  redirect("/grocery-list");
}

export async function addCustomGroceryItem(form: FormData) {
  const user = await requireUser();
  const listId = String(form.get("listId") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 180);
  const quantity = Number(form.get("quantity"));
  const unit = String(form.get("unit") ?? "item").trim().slice(0, 24) || "item";
  if (!name || !Number.isFinite(quantity) || quantity <= 0 || quantity > 100000) return;
  const list = await database().groceryList.findFirst({ where: { id: listId, userId: user.id }, select: { id: true } });
  if (!list) return;
  await database().groceryListItem.create({ data: { listId, name, quantity: quantity.toFixed(4), unit, category: "Custom" } , select: { id: true } });
  redirect(`/grocery-list/${listId}`);
}
