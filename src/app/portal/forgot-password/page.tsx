import Link from "next/link";
import BrandLogo from "@/components/ui/BrandLogo";
import { Card } from "@/components/ui/Card";

export default function PortalForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><BrandLogo compact={false} /></div>
        <Card className="w-full shadow-sm p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Customer Portal</p>
          <h1 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-foreground">Reset your password</h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            For security, password resets are handled by CleanCity. Please contact CleanCity support or your administrator to request a new portal activation link.
          </p>
          <p className="mt-3 text-sm leading-6 text-muted">
            If you have a new activation link, you can use it to set a new password.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/portal/login" className="inline-flex items-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover">Back to sign in</Link>
            <Link href="/#contact" className="inline-flex items-center rounded-xl border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface-muted">Contact CleanCity</Link>
          </div>
        </Card>
      </div>
    </main>
  );
}
