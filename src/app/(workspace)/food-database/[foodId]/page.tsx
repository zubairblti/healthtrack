import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { visibleFoods } from "@/lib/food/visibility";
import { retireFood } from "../actions";
import { FoodForm } from "../form";

async function FoodDetails({ params }: Pick<PageProps<"/food-database/[foodId]">, "params">) {
  const user = await requireUser();
  const { foodId } = await params;
  const prisma = database();
  const food = await prisma.foodItem.findFirst({
    where: { ...visibleFoods(user.id), id: foodId },
    include: {
      category: true, nutrients: { include: { nutrient: true }, orderBy: { nutrient: { name: "asc" } } },
      servings: { orderBy: { label: "asc" } },
    },
  });
  if (!food) notFound();
  const own = food.ownerId === user.id;
  const [categories, nutrients] = own ? await Promise.all([
    prisma.foodCategory.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.nutrient.findMany({ select: { code: true, name: true, unit: true }, orderBy: { name: "asc" } }),
  ]) : [[], []];
  const serving = food.servings.find((item) => item.label === "Custom serving");
  const initial = {
    name: food.name, categoryId: food.categoryId, servingGrams: serving?.grams.toString() ?? "",
    values: Object.fromEntries(food.nutrients.map(({ nutrient, per100g }) => [nutrient.code, per100g.toString()])),
    tags: Array.isArray(food.dietaryTags) ? food.dietaryTags.filter((value): value is string => typeof value === "string") : [],
  };

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto grid max-w-4xl gap-5">
        <Link href="/food-database" className="w-fit text-sm underline underline-offset-4">Food database</Link>
        <header>
          <h1 className="break-words text-3xl font-semibold tracking-tight">{food.name}</h1>
          <p className="mt-2 text-sm">{food.category?.name ?? "Uncategorized"} · {own ? "Private food" : food.sourceName ?? "Shared food"}</p>
          {food.sourceUrl && /^https:\/\/fdc\.nal\.usda\.gov\/food-details\/\d+\/nutrients$/.test(food.sourceUrl) && (
            <a href={food.sourceUrl} className="mt-2 inline-block text-sm underline underline-offset-4">View original USDA record</a>
          )}
        </header>
        <section className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          <h2 className="text-lg font-semibold">Nutrients per 100 g</h2>
          <p className="mt-1 text-sm text-[#415d54]">Missing values are unavailable. Preparation methods and local products can differ from this record.</p>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            {food.nutrients.map(({ nutrient, per100g }) => (
              <div key={nutrient.id} className="flex justify-between gap-4 border-b border-[#dbe8e2] pb-2 text-sm">
                <dt>{nutrient.name}</dt><dd>{per100g.toString()} {nutrient.unit}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          <h2 className="text-lg font-semibold">Serving weights</h2>
          {food.servings.length ? <ul className="mt-3 grid gap-2 text-sm">
            {food.servings.map(({ id, label, quantity, grams }) => (
              <li key={id}>{quantity.toString()} {label.toLowerCase()} · {grams.toString()} g</li>
            ))}
          </ul> : <p className="mt-2 text-sm">No household serving weight recorded.</p>}
        </section>
        {own && (
          <details className="rounded-xl border border-[#dbe8e2] bg-white p-5">
            <summary className="cursor-pointer font-semibold">Edit private food</summary>
            <div className="mt-4"><FoodForm foodId={food.id} initial={initial} categories={categories} nutrients={nutrients} /></div>
            <form action={retireFood.bind(null, food.id)} className="mt-4">
              <button type="submit" className="text-sm underline underline-offset-4">Retire food</button>
            </form>
          </details>
        )}
      </div>
    </main>
  );
}

export default function FoodPage(props: PageProps<"/food-database/[foodId]">) {
  return <Suspense fallback={<PageLoading message="Loading food…" />}><FoodDetails params={props.params} /></Suspense>;
}
