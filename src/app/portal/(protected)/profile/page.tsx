"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Card } from "@/components/ui/Card";
import { ErrorAlert, StatusAlert } from "@/components/ui/Alert";
import { Button, FormField, Input } from "@/components/ui/FormControls";
import { formatMoney } from "@/lib/money";

type Profile = {
  customerCode: string; name: string; email: string | null; phoneNumber: string | null; whatsappNumber: string;
  address: string; isActive: boolean; portalStatus: string;
  area: { name: string; collectionDay: string }; plan: { name: string; monthlyRate: string };
};

export default function PortalProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/portal/profile");
      const data = await res.json().catch(() => null);
      if (res.ok && data?.customer) {
        setProfile(data.customer);
        setEmail(data.customer.email ?? "");
        setPhoneNumber(data.customer.phoneNumber ?? "");
        setWhatsappNumber(data.customer.whatsappNumber ?? "");
      }
    })();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(""); setSuccess(""); setSaving(true);
    try {
      const res = await fetch("/api/portal/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, phoneNumber, whatsappNumber }) });
      const data = await res.json().catch(() => null);
      if (!res.ok) { setError(data?.error ?? "Could not save profile."); return; }
      setSuccess("Contact details updated.");
    } catch { setError("Could not reach the server."); } finally { setSaving(false); }
  }

  if (!profile) return <p className="text-sm text-muted">Loading profile...</p>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">Profile</h1>
        <p className="mt-1 text-sm text-muted">Your account and service information.</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-heading text-base font-semibold text-foreground">Account details</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div><dt className="text-muted">Customer ID</dt><dd className="font-mono font-medium text-foreground">{profile.customerCode}</dd></div>
            <div><dt className="text-muted">Name</dt><dd className="text-foreground">{profile.name}</dd></div>
            <div><dt className="text-muted">Service address</dt><dd className="text-foreground">{profile.address}</dd></div>
            <div><dt className="text-muted">Collection area</dt><dd className="text-foreground">{profile.area.name} ({profile.area.collectionDay})</dd></div>
            <div><dt className="text-muted">Plan</dt><dd className="text-foreground">{profile.plan.name} ({formatMoney(Number(profile.plan.monthlyRate))}/month)</dd></div>
            <div><dt className="text-muted">Account status</dt><dd className="text-foreground">{profile.portalStatus.replaceAll("_"," ")}</dd></div>
          </dl>
          <p className="mt-4 text-xs text-muted">Service details and account status changes require CleanCity administrator approval.</p>
        </Card>
        <Card>
          <h2 className="font-heading text-base font-semibold text-foreground">Contact information</h2>
          <p className="mt-1 text-sm text-muted">You can update your contact details below.</p>
          <form onSubmit={onSubmit} className="mt-4 space-y-4">
            <FormField label="Email address"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></FormField>
            <FormField label="Phone number"><Input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="+260..." /></FormField>
            <FormField label="WhatsApp number"><Input value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} placeholder="+260..." /></FormField>
            <ErrorAlert message={error} />
            <StatusAlert message={success} />
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save contact details"}</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
