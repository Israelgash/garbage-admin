import { AppError } from "@/lib/errors";
import { normalizeWhatsappNumber } from "@/lib/phone";
import { STRINGS } from "@/lib/strings";
import { isWhatsappTemplateKey, WHATSAPP_TEMPLATES } from "@/lib/whatsappTemplates";

const GRAPH_API_VERSION = "v22.0";

type SendTemplateResult = {
  providerMessageId: string;
  templateName: string;
  to: string;
};

function getWhatsappConfig() {
  const token = process.env.WHATSAPP_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneNumberId) {
    throw new AppError(STRINGS.messages.errors.notConfigured, 503);
  }
  return { token, phoneNumberId };
}

export async function sendTestTemplateMessage(input: unknown): Promise<SendTemplateResult> {
  const body = (input ?? {}) as {
    to?: unknown;
    templateName?: unknown;
    params?: unknown;
  };

  const rawTo = typeof body.to === "string" ? body.to : "";
  const normalizedTo = normalizeWhatsappNumber(rawTo);
  if (!normalizedTo) {
    throw new AppError(STRINGS.messages.errors.invalidPhone, 400);
  }

  const templateKey = body.templateName === undefined ? "hello_world" : body.templateName;
  if (!isWhatsappTemplateKey(templateKey)) {
    throw new AppError(STRINGS.messages.errors.invalidTemplate, 400);
  }

  const spec = WHATSAPP_TEMPLATES[templateKey];
  const rawParams = Array.isArray(body.params) ? body.params : [];
  const cleanParams = spec.params.map((paramSpec, index) => {
    const provided = rawParams[index];
    const value = typeof provided === "string" && provided.trim() ? provided.trim() : paramSpec.sample;
    return { type: "text" as const, text: value };
  });

  const { token, phoneNumberId } = getWhatsappConfig();
  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${encodeURIComponent(phoneNumberId)}/messages`;

  const templatePayload: Record<string, unknown> = {
    name: spec.key,
    language: { code: spec.languageCode },
  };
  if (cleanParams.length > 0) {
    templatePayload.components = [
      {
        type: "body",
        parameters: cleanParams,
      },
    ];
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: normalizedTo.slice(1), // Meta Cloud API expects E.164 digits without leading '+'
      type: "template",
      template: templatePayload,
    }),
  });

  const data = (await response.json().catch(() => null)) as {
    messages?: { id?: string }[];
    error?: { message?: string };
  } | null;

  if (!response.ok) {
    const providerMessage = data?.error?.message;
    throw new AppError(
      providerMessage ? `${STRINGS.messages.errors.providerPrefix}: ${providerMessage}` : STRINGS.messages.errors.sendFailed,
      response.status >= 400 && response.status < 500 ? 400 : 502,
    );
  }

  const providerMessageId = data?.messages?.[0]?.id ?? "";
  return {
    providerMessageId,
    templateName: spec.key,
    to: normalizedTo,
  };
}
