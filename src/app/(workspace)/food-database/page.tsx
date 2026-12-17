import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { visibleFoods } from "@/lib/food/visibility";
import { FoodForm } from "./form";

async function FoodDatabase({ searchParams }: Pick<PageProps<"/food-database">, "searchParams">) {
  const user = await requireUser();
  const params = await searchParams;
  const name = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const categoryId = typeof params.category === "string" && params.category ? params.category : undefined;
  const prisma = database();
  const [foods, categories, nutrients] = await Promise.all([
    prisma.foodItem.findMany({
      where: { ...visibleFoods(user.id), categoryId, name: name ? { contains: name } : undefined },
      select: { id: true, name: true, ownerId: true, sourceName: true, category: { select: { name: true } } },
      orderBy: [{ name: "asc" }, { id: "asc" }], take: 60,
    }),
    prisma.foodCategory.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.nutrient.findMany({ select: { code: true, name: true, unit: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto grid max-w-4xl gap-5">
        <Link href="/dashboard" className="w-fit text-sm underline underline-offset-4">Dashboard</Link>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">Food database</h1>
          <Link href="/recipes" className="text-sm underline underline-offset-4">Recipes</Link>
        </header>
        <details className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          <summary className="cursor-pointer font-semibold">Add a private food</summary>
          <div className="mt-4"><FoodForm categories={categories} nutrients={nutrients} /></div>
        </details>
        <section className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          <form action="/food-database" className="flex flex-wrap items-end gap-3">
            <label className="grid flex-1 gap-1 text-sm">Search foods<input name="q" className="auth-input" defaultValue={name} /></label>
            <label className="grid gap-1 text-sm">Category
              <select name="category" defaultValue={categoryId ?? ""} className="auth-input">
                <option value="">All categories</option>
                {categories.map(({ id, name: label }) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <button type="submit" className="auth-button">Search</button>
          </form>
          {foods.length === 0 ? <p className="mt-5 text-sm">No foods match this view.</p> : (
            <ul className="mt-5 divide-y divide-[#dbe8e2]">
              {foods.map((food) => (
                <li key={food.id} className="py-3">
                  <Link href={`/food-database/${food.id}`} className="font-medium underline underline-offset-4">{food.name}</Link>
                  <p className="mt-1 text-xs">{food.category?.name ?? "Uncategorized"} · {food.ownerId ? "Private food" : food.sourceName ?? "Shared catalog"}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

export default function FoodDatabasePage(props: PageProps<"/food-database">) {
  return <Suspense fallback={<PageLoading message="Loading foods…" />}><FoodDatabase searchParams={props.searchParams} /></Suspense>;
}
