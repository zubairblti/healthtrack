"use client";

import { useFormStatus } from "react-dom";
import { removeCatalogAlias, saveCatalogAlias } from "./actions";

function Submit({ children }: { children: string }) {
  const { pending } = useFormStatus();
  return <button className="text-sm underline" type="submit" disabled={pending}>{pending ? "Saving…" : children}</button>;
}

export function AliasControls({ foodId, aliases }: { foodId: string; aliases: { id: string; value: string; language: string | null }[] }) {
  return <div className="grid gap-2"><p className="font-medium">Aliases</p>{aliases.map((alias) => <div key={alias.id} className="flex flex-wrap items-center gap-2"><span>{alias.value} ({alias.language ?? "unspecified"})</span><form action={removeCatalogAlias}><input type="hidden" name="aliasId" value={alias.id} /><Submit>Remove</Submit></form></div>)}<form action={saveCatalogAlias} className="flex flex-wrap gap-2"><input type="hidden" name="foodId" value={foodId} /><input name="value" required maxLength={180} placeholder="English, Urdu or Roman Urdu alias" aria-label="Food alias" /><select name="language" aria-label="Alias language"><option value="en">English</option><option value="ur">Urdu</option><option value="roman-ur">Roman Urdu</option><option value="other">Other</option></select><Submit>Add alias</Submit></form></div>;
}
