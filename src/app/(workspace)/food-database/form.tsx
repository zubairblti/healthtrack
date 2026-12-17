"use client";

import { useActionState } from "react";
import { saveFood } from "./actions";

export function FoodForm({ categories, nutrients, initial, foodId = null }: {
  categories: { id: string; name: string }[];
  nutrients: { code: string; name: string; unit: string }[];
  initial?: { name: string; categoryId: string | null; servingGrams: string; values: Record<string, string>; tags: string[] };
  foodId?: string | null;
}) {
  const [state, action, pending] = useActionState(saveFood.bind(null, foodId), { message: "" });

  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">Food name<input name="name" className="auth-input" defaultValue={initial?.name} maxLength={180} required /></label>
        <label className="grid gap-1 text-sm">Category
          <select name="categoryId" defaultValue={initial?.categoryId ?? ""} className="auth-input" required>
            <option value="">Choose a category</option>
            {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm">Grams per serving (optional)<input name="servingGrams" className="auth-input" type="number" min="0.01" max="10000" step="0.01" defaultValue={initial?.servingGrams} /></label>
        <label className="grid gap-1 text-sm">Confirmed dietary pattern
          <select name="diet" className="auth-input" defaultValue={initial?.tags.includes("vegan") ? "vegan" : initial?.tags.includes("vegetarian") ? "vegetarian" : ""}>
            <option value="">Unspecified</option><option value="vegetarian">Vegetarian</option><option value="vegan">Vegan</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm"><input name="halal" type="checkbox" defaultChecked={initial?.tags.includes("halal")} /> I have confirmed this food is halal.</label>
      </div>
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-2 font-medium">Nutrients per 100 g</legend>
        <p className="text-sm sm:col-span-2">Use label or composition data. Leave an unavailable value blank.</p>
        {nutrients.map(({ code, name, unit }) => (
          <label key={code} className="grid gap-1 text-sm">
            {name} ({unit})
            <input name={`nutrient:${code}`} className="auth-input" type="number" step="0.00001" min="0" defaultValue={initial?.values[code]} />
          </label>
        ))}
      </fieldset>
      {state.message && <p role="alert" className="text-sm text-red-800">{state.message}</p>}
      <button type="submit" className="auth-button w-fit" disabled={pending}>{pending ? "Saving…" : "Save private food"}</button>
    </form>
  );
}
