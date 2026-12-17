"use client";

import { useActionState, useState } from "react";
import { editQuantity, logConsumption, removeConsumption } from "./actions";

export function ConsumptionForm({ date, foods, recipes }: {
  date: string;
  foods: { id: string; name: string; servings: { id: string; label: string }[] }[];
  recipes: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(logConsumption, { message: "" });
  const [selected, setSelected] = useState("");
  const [units, setUnits] = useState("g");
  const recipe = selected.startsWith("r-");
  const food = foods.find(({ id }) => `f-${id}` === selected);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="date" value={date} />
      <label className="grid gap-1 text-sm sm:col-span-2">Food or recipe
        <select name="source" className="auth-input" value={selected} onChange={(event) => {
          setSelected(event.target.value);
          setUnits(event.target.value.startsWith("r-") ? "serving" : "g");
        }} required>
          <option value="">Choose an item</option>
          <optgroup label="Foods">{foods.map(({ id, name }) => <option key={id} value={`f-${id}`}>{name}</option>)}</optgroup>
          {recipes.length > 0 && <optgroup label="Recipes">{recipes.map(({ id, name }) => <option key={id} value={`r-${id}`}>{name}</option>)}</optgroup>}
        </select>
      </label>
      <label className="grid gap-1 text-sm">Quantity<input name="quantity" type="number" min="0.0001" step="0.0001" className="auth-input" required /></label>
      <label className="grid gap-1 text-sm">Unit
        <select name="unit" className="auth-input" value={units} onChange={(event) => setUnits(event.target.value)}>
          {recipe ? <option value="serving">Serving</option> : (
            <>
              <option value="g">Grams</option><option value="kg">Kilograms</option>
              {food?.servings.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </>
          )}
        </select>
      </label>
      <label className="grid gap-1 text-sm">Meal name (optional)<input name="meal" maxLength={80} className="auth-input" /></label>
      {state.message && <p role="alert" className="text-sm text-red-800 sm:col-span-2">{state.message}</p>}
      <div className="sm:col-span-2"><button type="submit" disabled={pending} className="auth-button">{pending ? "Logging…" : "Log consumption"}</button></div>
    </form>
  );
}

export function ConsumptionControls({ id, quantity, date }: { id: string; quantity: string; date: string }) {
  const [state, change, pending] = useActionState(editQuantity.bind(null, id), { message: "" });
  return (
    <div className="mt-3 flex flex-wrap items-end gap-3">
      <form action={change} className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-sm">Quantity<input name="quantity" defaultValue={quantity} type="number" min="0.0001" step="0.0001" className="auth-input w-28" required /></label>
        <button type="submit" className="auth-button" disabled={pending}>Save quantity</button>
        {state.message && <p role="alert" className="text-sm text-red-800">{state.message}</p>}
      </form>
      <form action={removeConsumption.bind(null, id, date)}>
        <button type="submit" className="p-2 text-sm underline underline-offset-4">Remove entry</button>
      </form>
    </div>
  );
}
