import { RegisterForm } from "@/components/auth/register-form";

export const metadata = { title: "Create your account" };

export default function RegisterPage() {
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold">Create your account</h1>
      <p className="mt-1 text-sm text-muted">Join Ridon and start moving.</p>
      <RegisterForm role="passenger" />
    </div>
  );
}
