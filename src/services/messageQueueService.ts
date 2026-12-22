import { STRINGS } from "@/lib/strings";
import * as messageRepository from "@/repositories/messageRepository";
import { sendTemplateMessage, WhatsappSendError } from "@/services/whatsappService";

const DEFAULT_BATCH_LIMIT = 25;
const RATE_LIMIT_DELAY_MS = 80; // ~12.5 messages/sec, safely below Meta Cloud API rate limit
const MAX_ATTEMPTS = 3;
const RETRY_BACKOFF_MS = [60_000, 300_000, 900_000];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseTemplateParams(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => (typeof item === "string" ? item : String(item ?? "")));
}

export async function processMessageQueue(options?: {
  companyId?: string;
  limit?: number;
}) {
  const limit = Math.max(1, Math.min(100, options?.limit ?? DEFAULT_BATCH_LIMIT));
  const now = new Date();
  const dueMessages = await messageRepository.findDueQueuedMessages(
    limit,
    now,
    options?.companyId,
  );

  let sent = 0;
  let retried = 0;
  let failed = 0;

  for (let index = 0; index < dueMessages.length; index += 1) {
    const msg = dueMessages[index];
    const attemptNumber = msg.attempts + 1;

    if (msg.customer.optedOut) {
      await messageRepository.markFailed(
        msg.id,
        attemptNumber,
        STRINGS.messages.errors.optedOut,
      );
      failed += 1;
      continue;
    }

    if (!msg.customer.isActive) {
      await messageRepository.markFailed(
        msg.id,
        attemptNumber,
        STRINGS.messages.errors.inactiveCustomer,
      );
      failed += 1;
      continue;
    }

    try {
      const result = await sendTemplateMessage({
        to: msg.customer.whatsappNumber,
        templateName: msg.templateName,
        params: parseTemplateParams(msg.templateParams),
      });
      await messageRepository.markSent(
        msg.id,
        result.providerMessageId,
        attemptNumber,
        new Date(),
      );
      sent += 1;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : STRINGS.messages.errors.sendFailed;
      const retryable = error instanceof WhatsappSendError ? error.retryable : true;

      if (retryable && attemptNumber < MAX_ATTEMPTS) {
        const delayMs = RETRY_BACKOFF_MS[attemptNumber - 1] ?? 900_000;
        await messageRepository.markRetry(
          msg.id,
          attemptNumber,
          new Date(Date.now() + delayMs),
          message,
        );
        retried += 1;
      } else {
        await messageRepository.markFailed(msg.id, attemptNumber, message);
        failed += 1;
      }
    }

    if (index < dueMessages.length - 1) {
      await sleep(RATE_LIMIT_DELAY_MS);
    }
  }

  return {
    processed: dueMessages.length,
    sent,
    retried,
    failed,
  };
}
