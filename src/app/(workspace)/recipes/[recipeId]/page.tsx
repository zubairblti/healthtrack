import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { ingredientTotals } from "@/lib/food/nutrition";
import { visibleFoods } from "@/lib/food/visibility";
import { deleteRecipe } from "../actions";
import { RecipeForm } from "../form";

async function Recipe({ params }: Pick<PageProps<"/recipes/[recipeId]">, "params">) {
  const user = await requireUser();
  const { recipeId } = await params;
  const prisma = database();
  const recipe = await prisma.recipe.findFirst({
    where: { id: recipeId, OR: [{ ownerId: user.id }, { ownerId: null }] },
    include: {
      ingredients: {
        orderBy: { position: "asc" },
        include: { food: { include: { nutrients: { include: { nutrient: true } } } } },
      },
    },
  });
  if (!recipe) notFound();

  const own = recipe.ownerId === user.id;
  const foods = own ? await prisma.foodItem.findMany({
    where: visibleFoods(user.id), orderBy: { name: "asc" },
    select: { id: true, name: true, servings: { select: { id: true, label: true } } },
  }) : [];
  const definitions = new Map<string, { name: string; unit: string }>();
  const totals = ingredientTotals(recipe.ingredients.map(({ grams, food }) => ({
    grams: grams.toString(),
    nutrients: (food && (food.ownerId === null || food.ownerId === user.id) ? food.nutrients : [])
      .map(({ nutrient, per100g }) => {
        definitions.set(nutrient.code, nutrient);
        return { code: nutrient.code, per100g: per100g.toString() };
      }),
  })));

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto grid max-w-4xl gap-5">
        <Link href="/recipes" className="w-fit text-sm underline underline-offset-4">Recipes</Link>
        <header>
          <h1 className="break-words text-3xl font-semibold tracking-tight">{recipe.name}</h1>
          <p className="mt-2 text-sm">{recipe.servings.toString()} servings{recipe.cookedGrams ? ` · cooked yield ${recipe.cookedGrams.toString()} g` : ""}</p>
        </header>
        <section className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          <h2 className="text-lg font-semibold">Ingredients</h2>
          <ul className="mt-3 divide-y divide-[#dbe8e2] text-sm">
            {recipe.ingredients.map((item) => (
              <li key={item.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{item.foodName}</span>
                <span>{item.grams.toString()} g</span>
              </li>
            ))}
          </ul>
          {recipe.instructions && <p className="mt-4 whitespace-pre-wrap break-words text-sm">{recipe.instructions}</p>}
        </section>
        <section className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          <h2 className="text-lg font-semibold">Estimated nutrition</h2>
          <p className="mt-2 text-sm">Ingredient values are summed before cooking losses. Missing nutrient values are excluded and marked as incomplete.</p>
          {!totals.size && <p className="mt-3 text-sm">No ingredient nutrient data available.</p>}
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            {[...totals].sort(([a], [b]) => a.localeCompare(b)).map(([code, total]) => {
              const nutrient = definitions.get(code);
              const complete = total.measuredItems === recipe.ingredients.length;
              return (
                <div key={code} className="rounded-lg border border-[#dbe8e2] p-3 text-sm">
                  <dt className="font-medium">{nutrient?.name ?? code}</dt>
                  <dd>{complete ? "Total" : "Known subtotal"} {total.known.toDecimalPlaces(2).toString()} {nutrient?.unit}</dd>
                  {complete && <dd>Per serving {total.known.div(recipe.servings.toString()).toDecimalPlaces(2).toString()} {nutrient?.unit}</dd>}
                  {!complete && <dd>{recipe.ingredients.length - total.measuredItems} ingredient values missing</dd>}
                </div>
              );
            })}
          </dl>
        </section>
        {own && (
          <details className="rounded-xl border border-[#dbe8e2] bg-white p-5">
            <summary className="cursor-pointer font-semibold">Edit recipe</summary>
            <div className="mt-4">
              <RecipeForm recipeId={recipe.id} foods={foods} initial={{
                name: recipe.name, servings: recipe.servings.toString(), instructions: recipe.instructions,
                prepMinutes: recipe.prepMinutes, cookingMinutes: recipe.cookingMinutes, cookedGrams: recipe.cookedGrams?.toString() ?? "",
                ingredients: recipe.ingredients.map((item) => ({ foodId: item.foodId ?? "", quantity: item.grams.toString() })),
              }} />
            </div>
            <form action={deleteRecipe.bind(null, recipe.id)} className="mt-4">
              <button type="submit" className="text-sm underline underline-offset-4">Delete recipe</button>
            </form>
          </details>
        )}
      </div>
    </main>
  );
}

export default function RecipePage(props: PageProps<"/recipes/[recipeId]">) {
  return <Suspense fallback={<PageLoading message="Loading recipe…" />}><Recipe params={props.params} /></Suspense>;
}
