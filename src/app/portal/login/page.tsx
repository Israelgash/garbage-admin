"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import BrandLogo from "@/components/ui/BrandLogo";
import { Card } from "@/components/ui/Card";
import { ErrorAlert } from "@/components/ui/Alert";
import { Button, FormField, Input } from "@/components/ui/FormControls";

export default function CustomerPortalLoginPage() {
  const router = useRouter();
  const [customerCode, setCustomerCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/portal/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerCode, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Unable to sign in. Please try again.");
        return;
      }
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
            <h1 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-foreground">Welcome back</h1>
            <p className="mt-1 text-sm text-muted">Sign in with your CleanCity Customer ID and password.</p>
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 px-6 pb-6">
            <FormField label="Customer ID" hint="Example: CC-2026-000001">
              <Input value={customerCode} onChange={(e) => setCustomerCode(e.target.value)} placeholder="CC-2026-000001" autoComplete="username" />
            </FormField>
            <FormField label="Password">
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </FormField>
            <div className="flex items-center justify-between gap-3 text-sm">
              <label className="flex items-center gap-2 text-muted">
                <input type="checkbox" className="h-4 w-4 accent-primary" defaultChecked />
                Remember me
              </label>
              <Link href="/portal/forgot-password" className="font-medium text-primary hover:text-primary-hover hover:underline">Forgot password?</Link>
            </div>
            <ErrorAlert message={error} />
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Signing in..." : "Sign in"}
            </Button>
            <p className="text-center text-xs text-muted">
              Have an invitation link? <Link href="/portal/activate" className="font-medium text-primary hover:underline">Activate your account</Link>
            </p>
          </form>
        </Card>
        <p className="mt-4 text-center text-xs text-muted">
          <Link href="/" className="hover:text-foreground hover:underline">Back to CleanCity home</Link>
        </p>
      </div>
    </main>
  );
}
