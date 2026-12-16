"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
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
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">{STRINGS.login.title}</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          {STRINGS.login.email}
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            className="rounded border bg-transparent p-2"
          />
        </label>
        <label className="flex flex-col gap-1">
          {STRINGS.login.password}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="rounded border bg-transparent p-2"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={loading} className="rounded border p-2">
          {loading ? STRINGS.login.submitting : STRINGS.login.submit}
        </button>
      </form>
    </main>
  );
}
