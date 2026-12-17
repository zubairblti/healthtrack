import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { database } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { reportCategories } from "@/lib/reports/input";
import { AddReportForm } from "./forms";

const dateInput = z.iso.date();
const pageSize = 20;

async function Reports({ searchParams }: Pick<PageProps<"/medical-reports">, "searchParams">) {
  const user = await requireUser();
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const category = reportCategories.find((value) => value === params.category);
  const from = dateInput.safeParse(params.from);
  const to = dateInput.safeParse(params.to);
  const requestedPage = Number(params.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, 10000) : 1;
  const where: Prisma.MedicalReportWhereInput = {
    userId: user.id,
    category,
    OR: search ? [{ title: { contains: search } }, { laboratory: { contains: search } }] : undefined,
    reportDate: from.success || to.success ? {
      gte: from.success ? new Date(from.data) : undefined,
      lte: to.success ? new Date(to.data) : undefined,
    } : undefined,
  };
  const reports = await database().medicalReport.findMany({
    where, select: { id: true, title: true, laboratory: true, category: true, reportDate: true },
    orderBy: [{ reportDate: "desc" }, { id: "desc" }], skip: (page - 1) * pageSize, take: pageSize + 1,
  });
  function pageHref(index: number) {
    return `/medical-reports?${new URLSearchParams({
      page: String(index), q: search, category: category ?? "", from: from.data ?? "", to: to.data ?? "",
    })}`;
  }

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto grid max-w-4xl gap-5">
        <Link href="/dashboard" className="text-sm underline underline-offset-4">Dashboard</Link>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">Medical reports</h1>
          <Link href="/lab-results" className="text-sm underline underline-offset-4">Lab result history</Link>
        </header>
        <details className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          <summary className="cursor-pointer font-semibold">Add a report</summary>
          <div className="mt-4"><AddReportForm /></div>
        </details>
        <section className="rounded-xl border border-[#dbe8e2] bg-white p-5">
          <form action="/medical-reports" className="grid items-end gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">Search title or laboratory<input name="q" className="auth-input" defaultValue={search} maxLength={100} /></label>
            <label className="grid gap-1 text-sm">Category
              <select name="category" defaultValue={category ?? ""} className="auth-input">
                <option value="">All categories</option>
                {reportCategories.map((label) => <option key={label}>{label}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm">From<input name="from" type="date" className="auth-input" defaultValue={from.data} /></label>
            <label className="grid gap-1 text-sm">To<input name="to" type="date" className="auth-input" defaultValue={to.data} /></label>
            <button type="submit" className="auth-button w-fit">Filter reports</button>
          </form>
          {reports.length ? (
            <ul className="mt-5 divide-y divide-[#dbe8e2]">
              {reports.slice(0, pageSize).map((report) => (
                <li key={report.id} className="py-3">
                  <Link href={`/medical-reports/${report.id}`} className="font-medium underline underline-offset-4">{report.title}</Link>
                  <p className="mt-1 text-sm text-[#415d54]">{report.reportDate.toISOString().slice(0, 10)} · {report.category}{report.laboratory && ` · ${report.laboratory}`}</p>
                </li>
              ))}
            </ul>
          ) : <p className="mt-5 text-sm text-[#415d54]">No medical reports match this view.</p>}
          <nav aria-label="Report pages" className="mt-4 flex gap-4 text-sm">
            {page > 1 && <Link href={pageHref(page - 1)} className="underline underline-offset-4">Previous page</Link>}
            {reports.length > pageSize && <Link href={pageHref(page + 1)} className="underline underline-offset-4">Next page</Link>}
          </nav>
        </section>
      </div>
    </main>
  );
}

export default function MedicalReportsPage(props: PageProps<"/medical-reports">) {
  return <Suspense fallback={<PageLoading message="Loading reports…" />}><Reports searchParams={props.searchParams} /></Suspense>;
}
