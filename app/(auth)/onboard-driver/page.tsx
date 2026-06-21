import { RegisterForm } from "@/components/auth/register-form";

export const metadata = { title: "Drive with Ridon" };

export default function OnboardDriverPage() {
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold">Drive with Ridon</h1>
      <p className="mt-1 text-sm text-muted">
        Create your driver account. You&apos;ll add your vehicle, licence, and documents next.
      </p>
      <RegisterForm role="driver" />
    </div>
  );
}
