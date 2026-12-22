import { AppError } from "@/lib/errors";
import { normalizeWhatsappNumber } from "@/lib/phone";
import { STRINGS } from "@/lib/strings";
import { isWhatsappTemplateKey, WHATSAPP_TEMPLATES } from "@/lib/whatsappTemplates";

const GRAPH_API_VERSION = "v22.0";

export class WhatsappSendError extends AppError {
  retryable: boolean;

  constructor(message: string, status: number, retryable: boolean) {
    super(message, status);
    this.retryable = retryable;
  }
}

type SendTemplateResult = {
  providerMessageId: string;
  templateName: string;
  to: string;
};

function getWhatsappConfig() {
  const token = process.env.WHATSAPP_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneNumberId) {
    throw new WhatsappSendError(STRINGS.messages.errors.notConfigured, 503, false);
  }
  return { token, phoneNumberId };
}

export async function sendTemplateMessage(input: {
  to: string;
  templateName: string;
  params?: string[];
}): Promise<SendTemplateResult> {
  const normalizedTo = normalizeWhatsappNumber(input.to);
  if (!normalizedTo) {
    throw new WhatsappSendError(STRINGS.messages.errors.invalidPhone, 400, false);
  }

  if (!isWhatsappTemplateKey(input.templateName)) {
    throw new WhatsappSendError(STRINGS.messages.errors.invalidTemplate, 400, false);
  }

  const spec = WHATSAPP_TEMPLATES[input.templateName];
  const rawParams = Array.isArray(input.params) ? input.params : [];
  const cleanParams = spec.params.map((paramSpec, index) => {
    const provided = rawParams[index];
    const value =
      typeof provided === "string" && provided.trim() ? provided.trim() : paramSpec.sample;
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

  let response: Response;
  try {
    response = await fetch(url, {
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
  } catch (error) {
    const message = error instanceof Error ? error.message : STRINGS.messages.errors.sendFailed;
    throw new WhatsappSendError(message, 502, true);
  }

  const data = (await response.json().catch(() => null)) as {
    messages?: { id?: string }[];
    error?: { message?: string; code?: number };
  } | null;

  if (!response.ok) {
    const providerMessage = data?.error?.message;
    const isRetryable = response.status === 429 || response.status >= 500;
    throw new WhatsappSendError(
      providerMessage
        ? `${STRINGS.messages.errors.providerPrefix}: ${providerMessage}`
        : STRINGS.messages.errors.sendFailed,
      response.status >= 400 && response.status < 500 ? 400 : 502,
      isRetryable,
    );
  }

  return {
    providerMessageId: data?.messages?.[0]?.id ?? "",
    templateName: spec.key,
    to: normalizedTo,
  };
}

export async function sendTestTemplateMessage(input: unknown): Promise<SendTemplateResult> {
  const body = (input ?? {}) as {
    to?: unknown;
    templateName?: unknown;
    params?: unknown;
  };

  const to = typeof body.to === "string" ? body.to : "";
  const templateName =
    body.templateName === undefined
      ? "hello_world"
      : typeof body.templateName === "string"
        ? body.templateName
        : "";
  const params = Array.isArray(body.params)
    ? body.params.map((item) => (typeof item === "string" ? item : ""))
    : [];

  return sendTemplateMessage({ to, templateName, params });
}
