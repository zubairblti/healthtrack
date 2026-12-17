import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "./form";

export default function LoginPage() {
  return (
    <AuthShell heading="Sign in">
      <LoginForm />
      <Link href="/forgot-password" className="mt-4 inline-block text-sm font-medium underline underline-offset-4">Forgot password?</Link>
      <p className="mt-6 text-sm">
        New to HealthTrack?{" "}
        <Link href="/register" className="font-medium underline underline-offset-4">Create an account</Link>
      </p>
    </AuthShell>
  );
}
