import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ForgotPasswordForm } from "./form";

export default function ForgotPasswordPage() {
  return (
    <AuthShell heading="Forgot password">
      <ForgotPasswordForm />
      <Link href="/login" className="mt-6 inline-block text-sm font-medium underline underline-offset-4">Back to sign in</Link>
    </AuthShell>
  );
}
