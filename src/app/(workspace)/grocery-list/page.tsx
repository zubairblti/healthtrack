import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { createGroceryList } from "./actions";

export const instant = false;

export default async function GroceryListsPage() {
  const user = await requireUser();
  const [lists, plans] = await Promise.all([
    database().groceryList.findMany({ where: { userId: user.id }, include: { items: true }, orderBy: { createdAt: "desc" }, take: 20 }),
    database().dietPlan.findMany({ where: { userId: user.id, status: "ACTIVE" }, select: { id: true, title: true }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  return <main className="page-shell"><h1>Grocery lists</h1><p>Lists are generated from saved plan quantities.</p>
    {plans.length > 0 && <section className="card"><h2>Generate from a plan</h2>{plans.map((plan) => <form key={plan.id} action={createGroceryList.bind(null, plan.id)}><button className="auth-button" type="submit">Generate {plan.title}</button></form>)}</section>}
    <section className="card"><h2>Recent lists</h2>{lists.length === 0 ? <p>No grocery lists yet.</p> : <ul>{lists.map((list) => <li key={list.id}><Link href={`/grocery-list/${list.id}`}>{list.title}</Link> · {list.items.filter((item) => item.purchased).length}/{list.items.length} purchased</li>)}</ul>}</section>
  </main>;
}
