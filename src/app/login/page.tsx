"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ErrorAlert } from "@/components/ui/Alert";
import BrandLogo from "@/components/ui/BrandLogo";
import { Card } from "@/components/ui/Card";
import { Button, FormField, Input } from "@/components/ui/FormControls";
import { API_ROUTES, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch(API_ROUTES.login, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(data?.error ?? STRINGS.login.serverError);
        return;
      }
      router.push(ROUTES.dashboard);
      router.refresh();
    } catch {
      setError(STRINGS.login.networkError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <div className="flex w-full max-w-md flex-col">
        <div className="flex justify-center mb-8">
          <BrandLogo compact={false} />
        </div>

        <Card className="w-full shadow">
          <div className="px-6 py-4">
            <h1 className="font-heading text-xl font-semibold tracking-tight text-foreground">
              {STRINGS.login.title}
            </h1>
            <p className="mt-1 text-sm text-muted">
              Sign in to your CleanCity Admin account
            </p>
          </div>

          <form onSubmit={handleSubmit} className="px-6 py-4 flex flex-col gap-4">
            <FormField label={STRINGS.login.email}>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                placeholder="name@company.com"
              />
            </FormField>
            <FormField label={STRINGS.login.password}>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </FormField>
            <ErrorAlert message={error} />
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? STRINGS.login.submitting : STRINGS.login.submit}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}
