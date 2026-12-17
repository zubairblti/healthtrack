import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";

export const instant = false;
import { addCustomGroceryItem, toggleGroceryItem } from "../actions";

export default async function GroceryListPage({ params }: { params: Promise<{ listId: string }> }) {
  const user = await requireUser();
  const { listId } = await params;
  const list = await database().groceryList.findFirst({ where: { id: listId, userId: user.id }, include: { items: { orderBy: [{ purchased: "asc" }, { category: "asc" }, { name: "asc" }] } } });
  if (!list) notFound();
  return <main className="page-shell"><h1>{list.title}</h1><p>{list.startsOn?.toISOString().slice(0, 10)} to {list.endsOn?.toISOString().slice(0, 10)}</p><ul>{list.items.map((item) => <li key={item.id}><form action={toggleGroceryItem.bind(null, item.id, !item.purchased)}><button type="submit">{item.purchased ? "✓" : "○"}</button> {item.name} — {item.quantity.toString()} {item.unit}{item.category ? ` · ${item.category}` : ""}</form></li>)}</ul><section className="card"><h2>Add custom item</h2><form action={addCustomGroceryItem}><input type="hidden" name="listId" value={list.id} /><input name="name" required maxLength={180} placeholder="Item name" /><input name="quantity" required inputMode="decimal" type="number" min="0.01" step="0.01" placeholder="Quantity" /><input name="unit" maxLength={24} defaultValue="item" placeholder="Unit" /><button className="auth-button" type="submit">Add item</button></form></section></main>;
}
