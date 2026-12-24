"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import BrandLogo from "@/components/ui/BrandLogo";
import { Card } from "@/components/ui/Card";
import { ErrorAlert, StatusAlert } from "@/components/ui/Alert";
import { Button, FormField, Input } from "@/components/ui/FormControls";

export default function PortalActivateClient() {
  const router = useRouter();
  const search = useSearchParams();
  const token = search.get("token") ?? "";
  const [customerCode, setCustomerCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!token) {
      setError("This activation link is missing or invalid. Please use the link sent by CleanCity.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/portal/auth/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, customerCode, password, confirmPassword }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Activation failed. Please try again.");
        return;
      }
      setSuccess("Your portal account is active. Redirecting...");
      router.push("/portal/dashboard");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><BrandLogo compact={false} /></div>
        <Card className="w-full shadow-sm">
          <div className="px-6 py-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">Customer Portal</p>
            <h1 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-foreground">Activate your account</h1>
            <p className="mt-1 text-sm text-muted">Use the secure invitation from CleanCity to set your password.</p>
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 px-6 pb-6">
            {!token && <ErrorAlert message="This activation link is missing a token. Please open the full link sent by CleanCity." />}
            <FormField label="Customer ID" hint="Enter the Customer ID provided by CleanCity (e.g. CC-2026-000001)">
              <Input value={customerCode} onChange={(e) => setCustomerCode(e.target.value)} placeholder="CC-2026-000001" autoComplete="username" />
            </FormField>
            <FormField label="Create password" hint="At least 8 characters">
              <div className="relative">
                <Input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className="pr-10" />
                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground" aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </FormField>
            <FormField label="Confirm password">
              <Input type={showPassword ? "text" : "password"} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" />
            </FormField>
            <ErrorAlert message={error} />
            <StatusAlert message={success} />
            <Button type="submit" disabled={loading || !token} className="w-full">{loading ? "Activating..." : "Activate account"}</Button>
            <p className="text-center text-xs text-muted">Already activated? <Link href="/portal/login" className="font-medium text-primary hover:underline">Sign in</Link></p>
          </form>
        </Card>
      </div>
    </main>
  );
}
