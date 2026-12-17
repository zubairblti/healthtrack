import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { ChangePasswordForm, DeleteAccountForm } from "./forms";

async function Settings() {
  const user = await requireUser();

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-5 text-[#123d35] sm:p-10">
      <div className="mx-auto grid max-w-2xl gap-5">
        <Link href="/dashboard" className="w-fit underline underline-offset-4">Dashboard</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Account settings</h1>
        <p className="text-sm">{user.email}</p>
        <section className="rounded-2xl border border-[#dbe8e2] bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold">Change password</h2>
          <ChangePasswordForm />
        </section>
        <section className="rounded-2xl border border-[#dbe8e2] bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold">Your data</h2>
          <a href="/api/account/export" className="auth-button" download>Download personal data</a>
        </section>
        <section className="rounded-2xl border border-[#dbe8e2] bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold">Delete account</h2>
          <DeleteAccountForm />
        </section>
      </div>
    </main>
  );
}

export default function SettingsPage() {
  return <Suspense fallback={<PageLoading message="Loading settings…" />}><Settings /></Suspense>;
}
