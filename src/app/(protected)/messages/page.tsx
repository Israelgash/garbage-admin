"use client";

import { useState } from "react";
import { ErrorAlert, StatusAlert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { Button, FormField, Input, Select } from "@/components/ui/FormControls";
import { PageHeader } from "@/components/ui/PageHeader";
import { API_ROUTES } from "@/lib/roles";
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
    <div className="flex flex-col gap-6">
      <PageHeader title={text.title} subtitle={text.testDescription} />

      <Card className="max-w-xl">
        <h2 className="mb-4 text-lg font-semibold text-foreground">{text.testTitle}</h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FormField label={text.phoneLabel} hint={text.phoneHint}>
            <Input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+260971234567"
              required
            />
          </FormField>

          <FormField label={text.templateLabel}>
            <Select
              value={templateName}
              onChange={(e) => handleTemplateChange(e.target.value as WhatsappTemplateKey)}
            >
              {TEMPLATE_KEYS.map((key) => (
                <option key={key} value={key}>
                  {WHATSAPP_TEMPLATES[key].label}
                </option>
              ))}
            </Select>
          </FormField>

          <div className="flex flex-col gap-1 rounded-lg border border-border bg-surface-muted p-3 text-sm">
            <span className="font-semibold text-foreground">{text.previewLabel}</span>
            <p className="text-muted">{selectedSpec.bodyText}</p>
          </div>

          {selectedSpec.params.map((param) => (
            <FormField key={param.key} label={param.label}>
              <Input
                type="text"
                value={paramValues[param.key] ?? param.sample}
                onChange={(e) =>
                  setParamValues((prev) => ({ ...prev, [param.key]: e.target.value }))
                }
              />
            </FormField>
          ))}

          <ErrorAlert message={error} />
          <StatusAlert message={success} />

          <div>
            <Button type="submit" disabled={submitting}>
              {submitting ? text.sending : text.sendTest}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
