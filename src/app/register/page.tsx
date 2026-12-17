import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { RegistrationForm } from "./form";

export default function RegisterPage() {
  return (
    <AuthShell heading="Create your account">
      <RegistrationForm />
      <p className="mt-6 text-sm">
        Already registered?{" "}
        <Link href="/login" className="font-medium underline underline-offset-4">Sign in</Link>
      </p>
    </AuthShell>
  );
}
