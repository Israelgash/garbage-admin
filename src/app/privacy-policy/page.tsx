import Link from "next/link";

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-12 text-foreground sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm font-medium text-primary hover:underline">← Back to home</Link>
        <h1 className="mt-4 font-heading text-3xl font-bold tracking-tight">Privacy Policy</h1>
        <p className="mt-4 text-sm leading-7 text-muted">CleanCity respects customer and staff privacy. This page is a baseline policy placeholder and should be reviewed and approved by CleanCity management before production use.</p>
        <h2 className="mt-8 font-heading text-lg font-semibold">Information we handle</h2>
        <p className="mt-2 text-sm leading-7 text-muted">We may store customer account details (name, contact details, address, service area), billing and payment records, support requests, and portal access records needed to provide waste collection services.</p>
        <h2 className="mt-6 font-heading text-lg font-semibold">How information is used</h2>
        <p className="mt-2 text-sm leading-7 text-muted">Information is used to manage collections, billing, customer support, account access, and service communications.</p>
        <h2 className="mt-6 font-heading text-lg font-semibold">Access and security</h2>
        <p className="mt-2 text-sm leading-7 text-muted">Access is restricted by role and account. Customers can only access their own portal data after secure activation and sign-in.</p>
        <h2 className="mt-6 font-heading text-lg font-semibold">Contact</h2>
        <p className="mt-2 text-sm leading-7 text-muted">For privacy questions, contact CleanCity using the details on the website.</p>
      </div>
    </main>
  );
}
