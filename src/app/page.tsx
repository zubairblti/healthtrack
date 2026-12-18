import { HeartPulse } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#e8f5f0] p-5 text-[#123d35]">
      <section className="w-full max-w-2xl rounded-3xl border border-[#dbe8e2] bg-white p-7 sm:p-12">
        <div className="mb-6 inline-flex items-center gap-2 text-lg font-semibold">
          <HeartPulse aria-hidden="true" className="size-6" /> HealthTrack
        </div>
        <h1 className="max-w-xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Your health records in one place
        </h1>
        <p className="mt-4 text-base text-[#415d54]">
          Create a private account to get started.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link href="/register" className="auth-button">Create an account</Link>
          <Link href="/login" className="px-2 py-2 font-semibold underline underline-offset-4">Sign in</Link>
        </div>
      </section>
    </main>
  );
}
