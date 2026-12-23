"use client";

import Link from "next/link";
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
        setError(data?.error ?? STRINGS.login.invalid);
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
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-6 p-6">
      <div className="flex justify-center">
        <BrandLogo />
      </div>
      <Card>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <h1 className="font-display text-xl font-bold text-primary">{STRINGS.login.title}</h1>
          <FormField label={STRINGS.login.email}>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
            />
          </FormField>
          <FormField label={STRINGS.login.password}>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </FormField>
          <ErrorAlert message={error} />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? STRINGS.login.submitting : STRINGS.login.submit}
          </Button>
        </form>
      </Card>
      <div className="text-center text-xs text-muted">
        Looking for your household pickup schedule?{" "}
        <Link href={ROUTES.portal} className="font-semibold text-cyan hover:underline">
          Open Resident Portal →
        </Link>
      </div>
    </main>
  );
}
