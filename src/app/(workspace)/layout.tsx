import { Suspense, type ReactNode } from "react";
import { requireUser } from "@/lib/auth/session";
import { PageLoading } from "@/components/page-loading";
import { WorkspaceShell } from "@/components/workspace-shell";
import { SignOutButton } from "./dashboard/sign-out";

async function AuthenticatedWorkspace({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return <WorkspaceShell name={user.name} admin={user.role === "ADMIN"} signOut={<SignOutButton />}>
    {children}
  </WorkspaceShell>;
}

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageLoading message="Loading HealthTrack…" />}>
    <AuthenticatedWorkspace>{children}</AuthenticatedWorkspace>
  </Suspense>;
}
