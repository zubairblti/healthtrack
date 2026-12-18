"use client";

import { useActionState } from "react";
import { importCatalogFile } from "./actions";

export function ImportForm() {
  const [state, action, pending] = useActionState(importCatalogFile, { message: "" });
  return <form action={action} className="grid gap-3" aria-label="Import verified foods"><p className="text-sm text-muted-foreground">JSON or CSV is validated for provenance, categories, nutrient units, energy and serving measurements before any transaction.</p><p className="text-xs"><a className="underline" href="/admin/food-import-template.json" download>JSON template</a> · <a className="underline" href="/admin/food-import-template.csv" download>CSV template</a></p><input type="file" name="file" accept=".json,.csv,application/json,text/csv" required /><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="dryRun" /> Validate only (dry run)</label><button className="auth-button w-fit" type="submit" disabled={pending}>{pending ? "Validating…" : "Validate or import"}</button>{state.message && <p role="status" className="text-sm">{state.message}</p>}</form>;
}
