import type { MessageType } from "@/generated/prisma/enums";

export type WhatsappTemplateKey =
  | "hello_world"
  | "bills_ready"
  | "due_in_5_days"
  | "collection_coming"
  | "missed_pickup";

export type WhatsappTemplateSpec = {
  key: WhatsappTemplateKey;
  label: string;
  languageCode: string;
  category: "UTILITY" | "MARKETING";
  messageType: MessageType | null;
  bodyText: string;
  params: { key: string; label: string; sample: string }[];
};

export const WHATSAPP_TEMPLATES: Record<WhatsappTemplateKey, WhatsappTemplateSpec> = {
  hello_world: {
    key: "hello_world",
    label: "hello_world (Meta sandbox test)",
    languageCode: "en_US",
    category: "UTILITY",
    messageType: null,
    bodyText: "Welcome and congratulations!! This message demonstrates your ability to send a WhatsApp message notification from the Cloud API.",
    params: [],
  },
  bills_ready: {
    key: "bills_ready",
    label: "bills_ready (W2 / W5)",
    languageCode: "en",
    category: "UTILITY",
    messageType: "BILLS_READY",
    bodyText:
      "Hello {{1}}, your garbage collection bill for {{2}} is ready. Amount due: {{3}}. Due date: {{4}}. Reply STOP to opt out.",
    params: [
      { key: "customerName", label: "Customer name ({{1}})", sample: "Chanda Banda" },
      { key: "billingMonth", label: "Billing month ({{2}})", sample: "December 2026" },
      { key: "amount", label: "Amount due ({{3}})", sample: "ZMW 80.00" },
      { key: "dueDate", label: "Due date ({{4}})", sample: "2026-12-31" },
    ],
  },
  due_in_5_days: {
    key: "due_in_5_days",
    label: "due_in_5_days (W2 / W6)",
    languageCode: "en",
    category: "UTILITY",
    messageType: "DUE_REMINDER",
    bodyText:
      "Hello {{1}}, reminder that your garbage collection bill of {{2}} is due on {{3}} (in 5 days). Please settle to avoid service interruption. Reply STOP to opt out.",
    params: [
      { key: "customerName", label: "Customer name ({{1}})", sample: "Chanda Banda" },
      { key: "amount", label: "Amount due ({{2}})", sample: "ZMW 80.00" },
      { key: "dueDate", label: "Due date ({{3}})", sample: "2026-12-21" },
    ],
  },
  collection_coming: {
    key: "collection_coming",
    label: "collection_coming (W2 / W7)",
    languageCode: "en",
    category: "UTILITY",
    messageType: "COLLECTION_COMING",
    bodyText:
      "Hello {{1}}, waste collection for {{2}} is scheduled for {{3}}. Please place your bins outside by 07:00. Reply STOP to opt out.",
    params: [
      { key: "customerName", label: "Customer name ({{1}})", sample: "Chanda Banda" },
      { key: "areaName", label: "Area name ({{2}})", sample: "Kabulonga" },
      { key: "collectionDate", label: "Collection date ({{3}})", sample: "Monday, 21 Dec" },
    ],
  },
  missed_pickup: {
    key: "missed_pickup",
    label: "missed_pickup (W2 / W8)",
    languageCode: "en",
    category: "UTILITY",
    messageType: "COLLECTION_MISSED",
    bodyText:
      "Hello {{1}}, we apologize that waste collection in {{2}} was missed or delayed. Your new collection date is {{3}}. Reply STOP to opt out.",
    params: [
      { key: "customerName", label: "Customer name ({{1}})", sample: "Chanda Banda" },
      { key: "areaName", label: "Area name ({{2}})", sample: "Kabulonga" },
      { key: "newDate", label: "New collection date ({{3}})", sample: "Tuesday, 22 Dec" },
    ],
  },
};

export function isWhatsappTemplateKey(value: unknown): value is WhatsappTemplateKey {
  return typeof value === "string" && value in WHATSAPP_TEMPLATES;
}
