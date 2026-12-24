import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-12 text-foreground sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm font-medium text-primary hover:underline">← Back to home</Link>
        <h1 className="mt-4 font-heading text-3xl font-bold tracking-tight">Terms and Conditions</h1>
        <p className="mt-4 text-sm leading-7 text-muted">These terms are a baseline placeholder for CleanCity services and should be reviewed and approved by CleanCity management before production use.</p>
        <h2 className="mt-8 font-heading text-lg font-semibold">Service</h2>
        <p className="mt-2 text-sm leading-7 text-muted">CleanCity provides waste collection and related account services according to agreed schedules and service areas.</p>
        <h2 className="mt-6 font-heading text-lg font-semibold">Customer accounts</h2>
        <p className="mt-2 text-sm leading-7 text-muted">Customers are responsible for keeping portal login details secure. Customer IDs identify accounts and must not be shared as passwords.</p>
        <h2 className="mt-6 font-heading text-lg font-semibold">Billing</h2>
        <p className="mt-2 text-sm leading-7 text-muted">Bills and payment records shown in the portal reflect records maintained by CleanCity. For billing questions, contact CleanCity support.</p>
        <h2 className="mt-6 font-heading text-lg font-semibold">Contact</h2>
        <p className="mt-2 text-sm leading-7 text-muted">For questions about these terms, contact CleanCity using the details on the website.</p>
      </div>
    </main>
  );
}
