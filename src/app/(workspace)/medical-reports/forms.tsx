"use client";

import { useActionState, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { reportCategories } from "@/lib/reports/input";
import { deleteLabResult, deleteReport, editReport, extractReport, saveLabResult } from "./actions";

type ReportFields = {
  title?: string;
  laboratory?: string | null;
  category?: string;
  reportDate?: string;
  doctorName?: string | null;
  notes?: string | null;
};

function ReportMetadata({ initial = {} }: { initial?: ReportFields }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">Report title<input className="auth-input" name="title" defaultValue={initial.title} required maxLength={180} /></label>
      <label className="grid gap-1 text-sm">Report date<input className="auth-input" type="date" name="reportDate" defaultValue={initial.reportDate} required /></label>
      <label className="grid gap-1 text-sm">
        Category
        <select className="auth-input" name="category" defaultValue={initial.category ?? "Other"}>
          {reportCategories.map((category) => <option key={category}>{category}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">Laboratory<input className="auth-input" name="laboratory" defaultValue={initial.laboratory ?? ""} maxLength={180} /></label>
      <label className="grid gap-1 text-sm">Doctor (optional)<input className="auth-input" name="doctorName" defaultValue={initial.doctorName ?? ""} maxLength={120} /></label>
      <label className="grid gap-1 text-sm sm:col-span-2">Notes<textarea className="auth-input" name="notes" defaultValue={initial.notes ?? ""} maxLength={5000} /></label>
    </div>
  );
}

export function AddReportForm() {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setMessage("");
    startTransition(async () => {
      try {
        const response = await fetch("/api/reports", { method: "POST", body: form });
        const result = await response.json();
        if (!response.ok) {
          setMessage(result.error ?? "The report could not be saved.");
          return;
        }
        router.push(`/medical-reports/${result.id}`);
      } catch {
        setMessage("The report could not be saved. Try again.");
      }
    });
  }

  return (
    <form onSubmit={submit} aria-label="Add report" className="grid gap-4">
      <ReportMetadata />
      <label className="grid gap-1 text-sm">
        Original file (optional)
        <input name="original" type="file" accept=".pdf,.jpg,.jpeg,.png" className="auth-input" />
        <span className="text-xs">PDF, JPEG or PNG, up to 5 MB.</span>
      </label>
      {message && <p role="alert" className="text-sm text-red-800">{message}</p>}
      <button type="submit" disabled={pending} className="auth-button w-fit">{pending ? "Saving…" : "Save report"}</button>
    </form>
  );
}

export function ReportSettings({ reportId, initial }: { reportId: string; initial: ReportFields }) {
  const [editState, edit, editing] = useActionState(editReport.bind(null, reportId), { message: "" });
  const [deleteState, remove, removing] = useActionState(deleteReport.bind(null, reportId), { message: "" });
  return (
    <div className="grid gap-5">
      <details className="rounded-xl border border-[#dbe8e2] bg-white p-5">
        <summary className="cursor-pointer font-semibold">Edit report details</summary>
        <form action={edit} className="mt-4 grid gap-4">
          <ReportMetadata initial={initial} />
          {editState.message && <p role="alert" className="text-sm text-red-800">{editState.message}</p>}
          <button type="submit" disabled={editing} className="auth-button w-fit">Save details</button>
        </form>
      </details>
      <details className="rounded-xl border border-[#dbe8e2] bg-white p-5">
        <summary className="cursor-pointer font-semibold">Delete report</summary>
        <form action={remove} className="mt-4 grid gap-4">
          <label className="grid gap-1 text-sm">Type DELETE to confirm<input name="confirm" className="auth-input" required /></label>
          {deleteState.message && <p role="alert" className="text-sm text-red-800">{deleteState.message}</p>}
          <button type="submit" disabled={removing} className="auth-button w-fit">Delete report permanently</button>
        </form>
      </details>
    </div>
  );
}

type LabInitial = Partial<Record<"definitionId" | "name" | "numericValue" | "qualitativeValue" |
  "unit" | "lowerLimit" | "upperLimit" | "referenceText" | "notes", string | null>> & { verified?: boolean };

export function LabResultForm({ reportId, definitions, resultId = null, initial = {}, extracted = false }: {
  reportId: string;
  resultId?: string | null;
  definitions: { id: string; name: string }[];
  initial?: LabInitial;
  extracted?: boolean;
}) {
  const [state, action, pending] = useActionState(saveLabResult.bind(null, reportId, resultId, extracted), { message: "" });
  return (
    <div>
      <form action={action} aria-label={resultId ? "Edit laboratory result" : "Add laboratory result"} className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          Lab test definition (optional)
          <select name="definitionId" defaultValue={initial.definitionId ?? ""} className="auth-input">
            <option value="">Custom test</option>
            {definitions.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        {[
          ["name", "Test name"], ["numericValue", "Numeric result"], ["qualitativeValue", "Qualitative result"],
          ["unit", "Unit"], ["lowerLimit", "Lower reference limit"], ["upperLimit", "Upper reference limit"],
          ["referenceText", "Lab reference text"], ["notes", "Result notes"],
        ].map(([name, label]) => (
          <label key={name} className="grid gap-1 text-sm">
            {label}
            <input className="auth-input" name={name} defaultValue={initial[name as keyof Omit<LabInitial, "verified">] ?? ""} required={name === "name"} />
          </label>
        ))}
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input name="verified" type="checkbox" defaultChecked={initial.verified} />
          I checked this result against the original report.
        </label>
        {state.message && <p role="alert" className="text-sm text-red-800 sm:col-span-2">{state.message}</p>}
        <button type="submit" disabled={pending} className="auth-button w-fit">{resultId ? "Save result" : "Add result"}</button>
      </form>
      {resultId && (
        <form action={deleteLabResult.bind(null, reportId, resultId)} className="mt-3">
          <button type="submit" className="text-sm text-red-800 underline underline-offset-4">Remove result</button>
        </form>
      )}
    </div>
  );
}

export function ExtractReportButton({ reportId, retry }: { reportId: string; retry: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <button type="button" className="auth-button" disabled={pending}
      onClick={() => startTransition(() => extractReport(reportId))}>
      {pending ? "Extracting locally…" : retry ? "Retry extraction" : "Extract text locally"}
    </button>
  );
}
