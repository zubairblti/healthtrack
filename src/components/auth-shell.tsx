import type { ReactNode } from "react";
import { HeartPulse } from "lucide-react";
import Link from "next/link";

export function AuthShell({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f5f7fa] p-5 text-[#123d35]">
      <section className="w-full max-w-md rounded-2xl border border-[#dbe8e2] bg-white p-6 shadow-sm sm:p-9">
        <Link href="/" className="mb-8 inline-flex items-center gap-2 font-semibold">
          <HeartPulse aria-hidden="true" className="size-5" />
          HealthTrack
        </Link>
        <h1 className="mb-6 text-2xl font-semibold tracking-tight">{heading}</h1>
        {children}
      </section>
    </main>
  );
}
