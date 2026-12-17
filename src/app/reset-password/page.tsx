import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordForm } from "./form";

export default function ResetPasswordPage() {
  return (
    <AuthShell heading="Reset password">
      <ResetPasswordForm />
      <Link href="/forgot-password" className="mt-6 inline-block text-sm font-medium underline underline-offset-4">Request another reset link</Link>
    </AuthShell>
  );
}
