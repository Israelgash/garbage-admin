import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, CheckCircle2, Clock3, CreditCard, MapPin, Phone, ShieldCheck, Truck, Users } from "lucide-react";
import BrandLogo from "@/components/ui/BrandLogo";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

async function getPublicStats() {
  try {
    const [customers, areas, bills] = await Promise.all([
      db.customer.count(),
      db.area.count(),
      db.bill.count(),
    ]);
    return { customers, areas, bills };
  } catch {
    return null;
  }
}

const services = [
  {
    title: "Residential Waste Collection",
    description: "Reliable household garbage pickup designed to keep homes and neighborhoods clean and healthy.",
    image: "/images/services/waste-sorting-bins.jpg",
    alt: "Color-coded waste and recycling bins for residential collection",
  },
  {
    title: "Commercial Waste Collection",
    description: "Structured collection support for businesses and premises that need consistent, professional waste handling.",
    image: "/images/services/waste-disposal-truck.jpg",
    alt: "Waste disposal truck ready for commercial collection operations",
  },
  {
    title: "Scheduled Collections",
    description: "Planned collection routines by area so customers know when to expect service.",
    image: "/images/operations/collection-truck-city.jpg",
    alt: "Municipal waste collection truck operating on a city street",
  },
  {
    title: "Waste Transportation",
    description: "Safe movement of collected waste from pickup points to approved handling destinations.",
    image: "/images/operations/garbage-truck-street.jpg",
    alt: "Garbage truck on an urban street during collection operations",
  },
  {
    title: "Recycling & Waste Sorting",
    description: "Support for sorting and responsible handling of recyclable materials where available.",
    image: "/images/hero/recycling-bins-hero.jpg",
    alt: "Recycling bins used for waste sorting",
  },
  {
    title: "Community Sanitation",
    description: "Practical waste-management support that helps communities stay cleaner and more organized.",
    image: "/images/hero/garbage-collection-hero.jpg",
    alt: "Waste collection vehicle supporting community sanitation",
  },
];

const steps = [
  { icon: Users, title: "Register as a customer", text: "Your account is created by the CleanCity team with your service details." },
  { icon: ShieldCheck, title: "Receive your customer ID", text: "Every customer gets a unique ID for secure account identification." },
  { icon: CheckCircle2, title: "Activate portal access", text: "Use your secure invitation link to set your password and activate access." },
  { icon: CalendarDays, title: "Track collections & bills", text: "See your schedule, bills, payments, and account updates in one place." },
];

export default async function Home() {
  const stats = await getPublicStats();

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <BrandLogo />
            <div>
              <p className="font-heading text-base font-semibold leading-tight text-foreground">CleanCity</p>
              <p className="text-xs text-muted">Waste & Billing Operations</p>
            </div>
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted md:flex">
            <a href="#services" className="hover:text-foreground transition-colors">Services</a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors">How it works</a>
            <a href="#contact" className="hover:text-foreground transition-colors">Contact</a>
            <Link href="/login" className="hover:text-foreground transition-colors">Staff login</Link>
          </nav>
          <Link href="/portal/login" className="inline-flex items-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary-hover">
            Customer Portal
          </Link>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0">
          <Image src="/images/hero/garbage-collection-hero.jpg" alt="Municipal waste collection truck on a clean city street" fill priority className="object-cover" sizes="100vw" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#F6FCFF]/95 via-[#F6FCFF]/80 to-[#F6FCFF]/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-background/10" />
        </div>
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:py-28">
          <div className="max-w-2xl">
            <p className="inline-flex items-center rounded-full border border-primary/25 bg-white/70 px-3 py-1 text-xs font-semibold tracking-wide text-primary backdrop-blur">
              Cleaner communities, smarter operations
            </p>
            <h1 className="mt-5 font-heading text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Building Cleaner Communities, One Collection at a Time.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted sm:text-lg">
              Reliable waste collection, smarter operations and cleaner communities through modern waste management solutions.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#contact" className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary-hover">
                Get Started <ArrowRight className="h-4 w-4" />
              </a>
              <Link href="/portal/login" className="inline-flex items-center rounded-xl border border-border bg-white/80 px-5 py-3 text-sm font-semibold text-foreground backdrop-blur transition hover:bg-surface-muted">
                Customer Portal
              </Link>
              <a href="#contact" className="inline-flex items-center rounded-xl px-2 py-3 text-sm font-semibold text-primary hover:text-primary-hover">
                Contact Us
              </a>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-border/80 bg-white/75 p-4 backdrop-blur">
                <p className="text-2xl font-bold text-foreground">{stats ? stats.customers : "—"}</p>
                <p className="mt-1 text-xs text-muted">Registered customers</p>
              </div>
              <div className="rounded-2xl border border-border/80 bg-white/75 p-4 backdrop-blur">
                <p className="text-2xl font-bold text-foreground">{stats ? stats.areas : "—"}</p>
                <p className="mt-1 text-xs text-muted">Collection areas</p>
              </div>
              <div className="rounded-2xl border border-border/80 bg-white/75 p-4 backdrop-blur">
                <p className="text-2xl font-bold text-foreground">{stats ? stats.bills : "—"}</p>
                <p className="mt-1 text-xs text-muted">Bills managed</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-sm font-semibold text-primary">About CleanCity</p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground">A cleaner city starts with reliable service.</h2>
            <p className="mt-4 text-base leading-7 text-muted">
              CleanCity provides organized waste collection and billing operations for communities and businesses. We combine dependable collection services with clear account management so customers and staff can stay informed, on schedule, and in control.
            </p>
            <p className="mt-3 text-base leading-7 text-muted">
              From scheduled pickups to transparent billing and customer support, CleanCity is built to make waste management simpler and more reliable.
            </p>
          </div>
          <div className="relative overflow-hidden rounded-3xl border border-border bg-surface-muted shadow-sm">
            <Image src="/images/operations/garbage-truck-street.jpg" alt="Garbage collection truck serving an urban neighborhood" width={1200} height={800} className="h-full w-full object-cover" />
          </div>
        </div>
      </section>

      <section id="services" className="border-y border-border bg-surface-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">Our services</p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground">Waste management services built for real communities.</h2>
            <p className="mt-3 text-muted">Practical, dependable services supported by modern operations and clear customer communication.</p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <article key={s.title} className="group overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="relative h-44 overflow-hidden">
                  <Image src={s.image} alt={s.alt} fill className="object-cover transition duration-500 group-hover:scale-[1.03]" sizes="(max-width: 1024px) 100vw, 33vw" />
                </div>
                <div className="p-5">
                  <h3 className="font-heading text-lg font-semibold text-foreground">{s.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{s.description}</p>
                </div>
              </article>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted">Service availability may vary by area. Contact CleanCity for confirmation.</p>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-primary">How it works</p>
          <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground">Simple for customers. Clear for operations.</h2>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
                  <span className="text-xs font-semibold text-muted">Step {i + 1}</span>
                </div>
                <h3 className="mt-4 font-heading text-base font-semibold text-foreground">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{step.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-y border-border bg-surface-muted/40">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-16 sm:px-6 lg:grid-cols-3">
          {[
            { icon: Truck, title: "Reliable collections", text: "Organized routes and scheduled pickups help keep service consistent." },
            { icon: CreditCard, title: "Transparent billing", text: "Clear bills, balances, and payment records customers can understand." },
            { icon: Phone, title: "Customer support", text: "A direct line for service questions, billing enquiries, and support requests." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-primary"><Icon className="h-5 w-5" /></span>
                <h3 className="mt-4 font-heading text-lg font-semibold text-foreground">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{item.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-primary">Testimonials</p>
          <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground">Trusted by communities we serve.</h2>
          <p className="mt-3 text-sm text-muted">Sample testimonials shown for layout preview during development — replace with verified customer feedback before production publication.</p>
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {[
            { quote: "Collections have become more predictable and our area is noticeably cleaner.", name: "Sample Resident", role: "Residential customer (sample)" },
            { quote: "The billing records are clear and easy to follow. It saves us time every month.", name: "Sample Business Owner", role: "Commercial customer (sample)" },
            { quote: "Having one place for schedules, bills, and support makes communication much easier.", name: "Sample Community Representative", role: "Community contact (sample)" },
          ].map((t) => (
            <figure key={t.name} className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
              <blockquote className="text-sm leading-7 text-muted">“{t.quote}”</blockquote>
              <figcaption className="mt-4">
                <p className="text-sm font-semibold text-foreground">{t.name}</p>
                <p className="text-xs text-muted">{t.role}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section id="contact" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-primary">Contact us</p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground">Let’s keep your community clean.</h2>
            <p className="mt-3 text-muted">Reach out for service enquiries, onboarding, or customer support.</p>
            <div className="mt-6 space-y-4 text-sm">
              <div className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 text-primary" /><span className="text-muted">Lusaka, Zambia <span className="text-xs">(service coverage confirmed by area)</span></span></div>
              <div className="flex items-start gap-3"><Phone className="mt-0.5 h-4 w-4 text-primary" /><span className="text-muted">+260 900 000 000 <span className="text-xs">(replace with official company number)</span></span></div>
              <div className="flex items-start gap-3"><Clock3 className="mt-0.5 h-4 w-4 text-primary" /><span className="text-muted">Mon – Sat, 08:00 – 17:00</span></div>
            </div>
            <div className="mt-6 rounded-2xl border border-border bg-surface-muted/60 p-4 text-sm text-muted">
              <p className="font-medium text-foreground">Customer portal access</p>
              <p className="mt-1">Customers receive a unique Customer ID and a secure activation link from CleanCity admin.</p>
              <Link href="/portal/login" className="mt-3 inline-flex items-center gap-2 font-semibold text-primary hover:text-primary-hover">Go to Customer Portal <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
          <div className="rounded-3xl border border-border bg-surface p-6 shadow-sm">
            <h3 className="font-heading text-lg font-semibold text-foreground">Send an enquiry</h3>
            <p className="mt-1 text-sm text-muted">This form is for general enquiries. For account-specific support, use the customer portal.</p>
            <form className="mt-5 space-y-4" action="mailto:info@cleancity.example" method="post" encType="text/plain">
              <div>
                <label className="mb-1 block text-sm font-medium text-foreground">Full name</label>
                <input name="name" required className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none ring-primary/20 focus:ring-4" placeholder="Your name" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-foreground">Phone or email</label>
                <input name="contact" required className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none ring-primary/20 focus:ring-4" placeholder="How we can reach you" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-foreground">Message</label>
                <textarea name="message" required rows={4} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none ring-primary/20 focus:ring-4" placeholder="Tell us how we can help" />
              </div>
              <button type="submit" className="inline-flex items-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover">Send enquiry</button>
            </form>
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-[#17323B] text-[#EAF6FA]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-3">
              <BrandLogo compact />
              <span className="font-heading text-base font-semibold">CleanCity</span>
            </div>
            <p className="mt-3 text-sm text-[#B9D3DC]">Reliable waste collection and smarter billing operations for cleaner communities.</p>
          </div>
          <div>
            <p className="text-sm font-semibold">Services</p>
            <ul className="mt-3 space-y-2 text-sm text-[#B9D3DC]">
              <li>Residential collection</li>
              <li>Commercial collection</li>
              <li>Scheduled pickups</li>
              <li>Recycling support</li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">Portal</p>
            <ul className="mt-3 space-y-2 text-sm text-[#B9D3DC]">
              <li><Link href="/portal/login" className="hover:text-white">Customer Portal</Link></li>
              <li><Link href="/login" className="hover:text-white">Staff Login</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">Legal</p>
            <ul className="mt-3 space-y-2 text-sm text-[#B9D3DC]">
              <li><Link href="/privacy-policy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white">Terms and Conditions</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-[#A9C3CD]">
          © {new Date().getFullYear()} CleanCity. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
