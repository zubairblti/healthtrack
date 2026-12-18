import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { retireCatalogFood } from "./actions";

export const instant = false;

export default async function AdminPage() {
  await requireAdmin();
  const prisma = database();
  const [foods, recipes, nutrients, reports] = await Promise.all([
    prisma.foodItem.findMany({ where: { ownerId: null }, select: { id: true, name: true, sourceName: true, sourceUrl: true, retiredAt: true, _count: { select: { nutrients: true, servings: true } } }, orderBy: [{ retiredAt: "asc" }, { name: "asc" }], take: 100 }),
    prisma.recipe.findMany({ where: { ownerId: null }, select: { id: true, name: true, servings: true, _count: { select: { ingredients: true } } }, orderBy: { name: "asc" }, take: 100 }),
    prisma.nutrient.findMany({ select: { code: true, name: true, unit: true }, orderBy: { name: "asc" } }),
    prisma.medicalReport.count(),
  ]);
  return <main className="page-shell"><div className="flex flex-wrap items-center justify-between gap-3"><div><Link href="/dashboard" className="text-sm underline">Dashboard</Link><h1>Administrator panel</h1></div><span className="badge">Admin only</span></div>
    <p>Review source-backed catalog records and nutritional definitions. Dataset imports run through the validated command-line importer and are never edited into existence here.</p>
    <section className="card"><h2>Catalog foods ({foods.length})</h2><ul className="divide-y">{foods.map((food) => <li key={food.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><strong>{food.name}</strong><p className="text-sm">{food.sourceName ?? "No source recorded"} · {food._count.nutrients} nutrients · {food._count.servings} servings{food.retiredAt ? " · retired" : ""}</p>{food.sourceUrl && <a className="text-xs underline" href={food.sourceUrl} rel="noreferrer">Source</a>}</div>{!food.retiredAt && <form action={retireCatalogFood.bind(null, food.id)}><button className="text-sm underline" type="submit">Retire record</button></form>}</li>)}</ul></section>
    <section className="card"><h2>Shared recipes ({recipes.length})</h2><ul>{recipes.map((recipe) => <li key={recipe.id}>{recipe.name} · {recipe._count.ingredients} ingredients · {recipe.servings.toString()} servings</li>)}</ul></section>
    <section className="card"><h2>Nutrient definitions ({nutrients.length})</h2><p className="text-sm">{nutrients.map(({ name, unit }) => `${name} (${unit})`).join(" · ")}</p></section>
    <section className="card"><h2>Medical data</h2><p>{reports} medical reports are stored with ownership and verification controls.</p></section>
  </main>;
}
