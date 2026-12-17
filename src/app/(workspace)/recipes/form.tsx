"use client";

import { useActionState, useState } from "react";
import { saveRecipe } from "./actions";

type FoodOption = { id: string; name: string; servings: { id: string; label: string }[] };
type Ingredient = { foodId: string; quantity: string };
type RecipeInput = {
  name: string; servings: string; prepMinutes: number | null; cookingMinutes: number | null;
  cookedGrams: string; instructions: string | null; ingredients: Ingredient[];
};

export function RecipeForm({ foods, recipeId = null, initial }: { foods: FoodOption[]; recipeId?: string | null; initial?: RecipeInput }) {
  const [state, action, pending] = useActionState(saveRecipe.bind(null, recipeId), { message: "" });
  const [rows, setRows] = useState(() => (initial?.ingredients.length ? initial.ingredients : [{ foodId: "", quantity: "" }])
    .map((row, index) => ({ ...row, key: index, unit: "g" })));
  const [nextKey, setNextKey] = useState(rows.length);
  const update = (key: number, change: Partial<{ foodId: string; quantity: string; unit: string }>) =>
    setRows((items) => items.map((row) => row.key === key ? { ...row, ...change } : row));

  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">Recipe name<input name="name" className="auth-input" defaultValue={initial?.name} required maxLength={180} /></label>
        <label className="grid gap-1 text-sm">Servings<input name="servings" className="auth-input" type="number" min="0.01" max="10000" step="0.01" defaultValue={initial?.servings ?? "1"} required /></label>
        <label className="grid gap-1 text-sm">Preparation time (minutes)<input name="prepMinutes" className="auth-input" type="number" min="0" max="9999" defaultValue={initial?.prepMinutes ?? ""} /></label>
        <label className="grid gap-1 text-sm">Cooking time (minutes)<input name="cookingMinutes" className="auth-input" type="number" min="0" max="9999" defaultValue={initial?.cookingMinutes ?? ""} /></label>
        <label className="grid gap-1 text-sm">Cooked recipe weight (g)<input name="cookedGrams" className="auth-input" type="number" min="0.0001" step="0.0001" defaultValue={initial?.cookedGrams} /></label>
        <label className="grid gap-1 text-sm sm:col-span-2">Cooking method<textarea name="instructions" className="auth-input" defaultValue={initial?.instructions ?? ""} maxLength={6000} /></label>
      </div>
      <fieldset className="grid gap-3">
        <legend className="mb-2 font-medium">Ingredients</legend>
        {rows.map((row) => {
          const servings = foods.find(({ id }) => id === row.foodId)?.servings ?? [];
          return (
            <div key={row.key} className="grid gap-2 rounded-lg border border-[#dbe8e2] p-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm sm:col-span-2">Ingredient
                <select name="foodId" className="auth-input" value={row.foodId} onChange={(event) => update(row.key, { foodId: event.target.value, unit: "g" })} required>
                  <option value="">Choose a food</option>
                  {foods.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm">Quantity<input name="quantity" className="auth-input" type="number" min="0.0001" step="0.0001" value={row.quantity} onChange={(event) => update(row.key, { quantity: event.target.value })} required /></label>
              <label className="grid gap-1 text-sm">Unit
                <select name="unit" className="auth-input" value={row.unit} onChange={(event) => update(row.key, { unit: event.target.value })}>
                  <option value="g">Grams</option><option value="kg">Kilograms</option>
                  {servings.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                </select>
              </label>
              {rows.length > 1 && <button type="button" onClick={() => setRows((items) => items.filter(({ key }) => key !== row.key))} className="w-fit text-sm underline underline-offset-4">Remove ingredient</button>}
            </div>
          );
        })}
        {rows.length < 30 && (
          <button type="button" onClick={() => {
            setRows((items) => [...items, { key: nextKey, foodId: "", quantity: "", unit: "g" }]);
            setNextKey(nextKey + 1);
          }} className="w-fit text-sm underline underline-offset-4">Add ingredient</button>
        )}
      </fieldset>
      {state.message && <p role="alert" className="text-sm text-red-800">{state.message}</p>}
      <button type="submit" className="auth-button w-fit" disabled={pending || foods.length === 0}>Save recipe</button>
    </form>
  );
}
