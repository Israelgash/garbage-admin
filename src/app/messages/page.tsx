"use client";

import Link from "next/link";
import { useState } from "react";
import { API_ROUTES, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";
import { WHATSAPP_TEMPLATES, type WhatsappTemplateKey } from "@/lib/whatsappTemplates";

const TEMPLATE_KEYS = Object.keys(WHATSAPP_TEMPLATES) as WhatsappTemplateKey[];

export default function MessagesPage() {
  const [phone, setPhone] = useState("");
  const [templateName, setTemplateName] = useState<WhatsappTemplateKey>("hello_world");
  const [paramValues, setParamValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const text = STRINGS.messages;
  const selectedSpec = WHATSAPP_TEMPLATES[templateName];

  function handleTemplateChange(nextKey: WhatsappTemplateKey) {
    setTemplateName(nextKey);
    const defaults: Record<string, string> = {};
    for (const p of WHATSAPP_TEMPLATES[nextKey].params) {
      defaults[p.key] = p.sample;
    }
    setParamValues(defaults);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const params = selectedSpec.params.map((p) => paramValues[p.key] ?? p.sample);
      const response = await fetch(API_ROUTES.whatsappTest, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: phone, templateName, params }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.error ?? STRINGS.errors.server);
        return;
      }
      setSuccess(text.sentSuccess(data.templateName, data.to, data.providerMessageId ?? ""));
    } catch {
      setError(STRINGS.errors.network);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{text.title}</h1>
        <Link href={ROUTES.dashboard} className="underline">
          {STRINGS.nav[ROUTES.dashboard]}
        </Link>
      </div>

      <section className="flex max-w-xl flex-col gap-4 rounded border p-5">
        <div>
          <h2 className="text-lg font-semibold">{text.testTitle}</h2>
          <p className="text-sm">{text.testDescription}</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            {text.phoneLabel}
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+260971234567"
              required
              className="rounded border bg-transparent p-2"
            />
            <span className="text-xs">{text.phoneHint}</span>
          </label>

          <label className="flex flex-col gap-1">
            {text.templateLabel}
            <select
              value={templateName}
              onChange={(e) => handleTemplateChange(e.target.value as WhatsappTemplateKey)}
              className="rounded border bg-transparent p-2"
            >
              {TEMPLATE_KEYS.map((key) => (
                <option key={key} value={key}>
                  {WHATSAPP_TEMPLATES[key].label}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-col gap-1 rounded border p-3 text-sm">
            <span className="font-medium">{text.previewLabel}</span>
            <p>{selectedSpec.bodyText}</p>
          </div>

          {selectedSpec.params.map((param) => (
            <label key={param.key} className="flex flex-col gap-1">
              {param.label}
              <input
                type="text"
                value={paramValues[param.key] ?? param.sample}
                onChange={(e) =>
                  setParamValues((prev) => ({ ...prev, [param.key]: e.target.value }))
                }
                className="rounded border bg-transparent p-2"
              />
            </label>
          ))}

          {error && <p role="alert">{error}</p>}
          {success && <p role="status">{success}</p>}

          <div>
            <button
              type="submit"
              disabled={submitting}
              className="rounded border px-4 py-2 font-medium disabled:opacity-50"
            >
              {submitting ? text.sending : text.sendTest}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
