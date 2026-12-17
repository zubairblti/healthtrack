import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { visibleFoods } from "@/lib/food/visibility";
import { RecipeForm } from "./form";

async function Recipes() {
  const user = await requireUser();
  const prisma = database();
  const [foods, recipes] = await Promise.all([
    prisma.foodItem.findMany({
      where: visibleFoods(user.id), orderBy: { name: "asc" },
      select: { id: true, name: true, servings: { select: { id: true, label: true } } },
    }),
    prisma.recipe.findMany({
      where: { OR: [{ ownerId: user.id }, { ownerId: null }] }, orderBy: { name: "asc" },
      select: { id: true, name: true, servings: true, cookingMinutes: true },
    }),
  ]);

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto grid max-w-4xl gap-5">
        <Link href="/food-database" className="w-fit text-sm underline underline-offset-4">Food database</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Recipes</h1>
        <details className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          <summary className="cursor-pointer font-semibold">Create a recipe</summary>
          <div className="mt-4">
            {foods.length ? <RecipeForm foods={foods} /> : <p className="text-sm">Add a food to the catalog before creating a recipe.</p>}
          </div>
        </details>
        <section className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          {!recipes.length ? <p className="text-sm">No recipes saved yet.</p> : (
            <ul className="divide-y divide-[#dbe8e2]">
              {recipes.map((recipe) => (
                <li key={recipe.id} className="py-3">
                  <Link href={`/recipes/${recipe.id}`} className="font-medium underline underline-offset-4">{recipe.name}</Link>
                  <p className="mt-1 text-sm">{recipe.servings.toString()} servings{recipe.cookingMinutes === null ? "" : ` · ${recipe.cookingMinutes} minutes cooking`}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

export default function RecipesPage() {
  return <Suspense fallback={<PageLoading message="Loading recipes…" />}><Recipes /></Suspense>;
}
