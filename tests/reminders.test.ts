import { beforeEach, describe, expect, it, vi } from "vitest";
import * as billRepository from "@/repositories/billRepository";
import * as messageRepository from "@/repositories/messageRepository";
import { listBillsDueSoon } from "@/services/dueService";
import { processMessageQueue } from "@/services/messageQueueService";
import {
  processWhatsappWebhook,
  runDueDateReminders,
} from "@/services/messagingService";
import { sendTemplateMessage, WhatsappSendError } from "@/services/whatsappService";

vi.mock("@/lib/db", () => ({
  db: {
    company: { findMany: vi.fn() },
    customer: { findMany: vi.fn(), findFirst: vi.fn() },
  },
}));

vi.mock("@/repositories/billRepository", () => ({
  listByCompany: vi.fn(),
  findById: vi.fn(),
  listActiveCustomersWithPlan: vi.fn(),
  listBilledCustomerIdsForMonth: vi.fn(),
  createBatch: vi.fn(),
  listDueInWindow: vi.fn(),
  listByMonthForNotices: vi.fn(),
  listUnpaidWithCustomer: vi.fn(),
}));

vi.mock("@/repositories/areaRepository", () => ({
  listByCompany: vi.fn(),
}));

vi.mock("@/repositories/messageRepository", () => ({
  createBatchMessages: vi.fn(),
  findDueQueuedMessages: vi.fn(),
  markSent: vi.fn(),
  markRetry: vi.fn(),
  markFailed: vi.fn(),
  updateStatusByProviderId: vi.fn(),
  findById: vi.fn(),
  requeueMessage: vi.fn(),
  findAlreadyNotifiedBillIds: vi.fn(),
  listMessages: vi.fn(),
  listRecentForBatches: vi.fn(),
  setOptOutByWhatsappNumber: vi.fn(),
}));

vi.mock("@/services/whatsappService", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/whatsappService")>();
  return {
    ...actual,
    sendTemplateMessage: vi.fn(),
  };
});

describe("5-day due list, reminders, queue retries & STOP opt-out (B9, W3, W6, W9, W10)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("computes due-in-5-days list and eligibility flags accurately (B9)", async () => {
    const reference = new Date(Date.UTC(2026, 11, 20, 10, 0, 0));
    vi.mocked(billRepository.listDueInWindow).mockResolvedValue([
      {
        id: "bill-1",
        companyId: "comp-1",
        customerId: "cust-1",
        billingMonth: new Date(Date.UTC(2026, 11, 1)),
        amount: "80.00" as never,
        dueDate: new Date(Date.UTC(2026, 11, 25)),
        status: "UNPAID",
        createdById: "user-1",
        createdAt: new Date(),
        customer: {
          id: "cust-1",
          name: "Chanda Banda",
          whatsappNumber: "+260971111111",
          isActive: true,
          optedOut: false,
          area: { id: "area-1", name: "Kabulonga" },
          plan: { id: "plan-1", name: "Household" },
        },
        payments: [],
      },
      {
        id: "bill-2",
        companyId: "comp-1",
        customerId: "cust-2",
        billingMonth: new Date(Date.UTC(2026, 11, 1)),
        amount: "250.00" as never,
        dueDate: new Date(Date.UTC(2026, 11, 20)),
        status: "PART_PAID",
        createdById: "user-1",
        createdAt: new Date(),
        customer: {
          id: "cust-2",
          name: "Phiri Traders",
          whatsappNumber: "+260972222222",
          isActive: true,
          optedOut: true,
          area: { id: "area-2", name: "Chilenje" },
          plan: { id: "plan-2", name: "Business" },
        },
        payments: [{ amount: "100.00" as never }],
      },
    ]);

    const result = await listBillsDueSoon("comp-1", 5, reference);

    expect(result.windowStart).toBe("2026-12-20");
    expect(result.windowEnd).toBe("2026-12-25");
    expect(result.summary).toEqual({
      totalBills: 2,
      totalBalance: 230,
      eligibleCount: 1,
      optedOutCount: 1,
    });
    expect(result.bills[0].daysUntilDue).toBe(5);
    expect(result.bills[0].eligibleForReminder).toBe(true);
    expect(result.bills[1].daysUntilDue).toBe(0);
    expect(result.bills[1].eligibleForReminder).toBe(false);
  });

  it("queues 5-day reminders skipping opted-out and already-reminded bills (W6)", async () => {
    vi.mocked(billRepository.listDueInWindow).mockResolvedValue([
      {
        id: "bill-eligible",
        companyId: "comp-1",
        customerId: "cust-1",
        billingMonth: new Date(Date.UTC(2026, 11, 1)),
        amount: "80.00" as never,
        dueDate: new Date(Date.UTC(2026, 11, 25)),
        status: "UNPAID",
        createdById: null,
        createdAt: new Date(),
        customer: {
          id: "cust-1",
          name: "Chanda Banda",
          whatsappNumber: "+260971111111",
          isActive: true,
          optedOut: false,
          area: { id: "area-1", name: "Kabulonga" },
          plan: { id: "plan-1", name: "Household" },
        },
        payments: [],
      },
      {
        id: "bill-opted-out",
        companyId: "comp-1",
        customerId: "cust-2",
        billingMonth: new Date(Date.UTC(2026, 11, 1)),
        amount: "80.00" as never,
        dueDate: new Date(Date.UTC(2026, 11, 25)),
        status: "UNPAID",
        createdById: null,
        createdAt: new Date(),
        customer: {
          id: "cust-2",
          name: "Opted Out User",
          whatsappNumber: "+260972222222",
          isActive: true,
          optedOut: true,
          area: { id: "area-1", name: "Kabulonga" },
          plan: { id: "plan-1", name: "Household" },
        },
        payments: [],
      },
      {
        id: "bill-already-sent",
        companyId: "comp-1",
        customerId: "cust-3",
        billingMonth: new Date(Date.UTC(2026, 11, 1)),
        amount: "80.00" as never,
        dueDate: new Date(Date.UTC(2026, 11, 25)),
        status: "UNPAID",
        createdById: null,
        createdAt: new Date(),
        customer: {
          id: "cust-3",
          name: "Already Reminded",
          whatsappNumber: "+260973333333",
          isActive: true,
          optedOut: false,
          area: { id: "area-1", name: "Kabulonga" },
          plan: { id: "plan-1", name: "Household" },
        },
        payments: [],
      },
    ]);
    vi.mocked(messageRepository.findAlreadyNotifiedBillIds).mockResolvedValue([
      { billId: "bill-already-sent" },
    ]);
    vi.mocked(messageRepository.createBatchMessages).mockResolvedValue({ count: 1 });
    vi.mocked(messageRepository.findDueQueuedMessages).mockResolvedValue([]);

    const result = await runDueDateReminders({ companyId: "comp-1", days: 5 });

    expect(result.queuedCount).toBe(1);
    expect(result.skippedOptOut).toBe(1);
    expect(result.alreadySentCount).toBe(1);
    expect(messageRepository.createBatchMessages).toHaveBeenCalledWith([
      expect.objectContaining({
        customerId: "cust-1",
        billId: "bill-eligible",
        type: "DUE_REMINDER",
        templateName: "due_in_5_days",
      }),
    ]);
  });

  it("retries transient errors, blocks opted-out customers, and marks sent (W3, W10)", async () => {
    vi.mocked(messageRepository.findDueQueuedMessages).mockResolvedValue([
      {
        id: "msg-opted-out",
        companyId: "comp-1",
        customerId: "cust-1",
        areaId: null,
        billId: null,
        batchId: "b-1",
        type: "COLLECTION_COMING",
        templateName: "collection_coming",
        templateParams: ["Opted Out", "Kabulonga", "Monday"],
        status: "QUEUED",
        providerMessageId: null,
        errorMessage: null,
        attempts: 0,
        nextRetryAt: null,
        scheduledFor: null,
        sentAt: null,
        createdById: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        customer: {
          id: "cust-1",
          name: "Opted Out",
          whatsappNumber: "+260971111111",
          isActive: true,
          optedOut: true,
        },
      },
      {
        id: "msg-retry",
        companyId: "comp-1",
        customerId: "cust-2",
        areaId: null,
        billId: null,
        batchId: "b-1",
        type: "COLLECTION_COMING",
        templateName: "collection_coming",
        templateParams: ["Retry User", "Kabulonga", "Monday"],
        status: "QUEUED",
        providerMessageId: null,
        errorMessage: null,
        attempts: 0,
        nextRetryAt: null,
        scheduledFor: null,
        sentAt: null,
        createdById: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        customer: {
          id: "cust-2",
          name: "Retry User",
          whatsappNumber: "+260972222222",
          isActive: true,
          optedOut: false,
        },
      },
      {
        id: "msg-ok",
        companyId: "comp-1",
        customerId: "cust-3",
        areaId: null,
        billId: null,
        batchId: "b-1",
        type: "COLLECTION_COMING",
        templateName: "collection_coming",
        templateParams: ["Ok User", "Kabulonga", "Monday"],
        status: "QUEUED",
        providerMessageId: null,
        errorMessage: null,
        attempts: 0,
        nextRetryAt: null,
        scheduledFor: null,
        sentAt: null,
        createdById: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        customer: {
          id: "cust-3",
          name: "Ok User",
          whatsappNumber: "+260973333333",
          isActive: true,
          optedOut: false,
        },
      },
    ]);

    vi.mocked(sendTemplateMessage)
      .mockRejectedValueOnce(new WhatsappSendError("Rate limit", 429, true))
      .mockResolvedValueOnce({
        providerMessageId: "wamid.123",
        templateName: "collection_coming",
        to: "+260973333333",
      });

    const summary = await processMessageQueue({ companyId: "comp-1", limit: 10 });

    expect(summary).toEqual({ processed: 3, sent: 1, retried: 1, failed: 1 });
    expect(messageRepository.markFailed).toHaveBeenCalledWith(
      "msg-opted-out",
      1,
      expect.stringMatching(/opted out/i),
    );
    expect(messageRepository.markRetry).toHaveBeenCalledWith(
      "msg-retry",
      1,
      expect.any(Date),
      "Rate limit",
    );
    expect(messageRepository.markSent).toHaveBeenCalledWith(
      "msg-ok",
      "wamid.123",
      1,
      expect.any(Date),
    );
  });

  it("handles webhook delivery statuses (W9) and STOP opt-out replies (W10)", async () => {
    const result = await processWhatsappWebhook({
      entry: [
        {
          changes: [
            {
              value: {
                statuses: [
                  { id: "wamid.1", status: "delivered" },
                  { id: "wamid.2", status: "read" },
                ],
                messages: [
                  { from: "260971234567", type: "text", text: { body: " stop " } },
                ],
              },
            },
          ],
        },
      ],
    });

    expect(result).toEqual({ statusUpdates: 2, optOuts: 1, optIns: 0 });
    expect(messageRepository.updateStatusByProviderId).toHaveBeenCalledWith(
      "wamid.1",
      "DELIVERED",
      undefined,
    );
    expect(messageRepository.updateStatusByProviderId).toHaveBeenCalledWith(
      "wamid.2",
      "READ",
      undefined,
    );
    expect(messageRepository.setOptOutByWhatsappNumber).toHaveBeenCalledWith(
      "+260971234567",
      true,
    );
  });
});
