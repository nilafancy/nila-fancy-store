import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { CustomerAuthForm } from "@/components/storefront/customer-auth-form";

export default function LoginPage() {
  return (
    <StorefrontShell>
      <div className="bg-[#FFF8FA] px-4 py-16 sm:py-24">
        <CustomerAuthForm mode="login" />
      </div>
    </StorefrontShell>
  );
}
