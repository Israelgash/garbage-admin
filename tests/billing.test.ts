import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  defaultDueDateForMonth,
  parseBillingMonth,
  parseDateOnly,
} from "@/lib/dates";
import { runMonthlyBillRun, serializeBill } from "@/services/billService";
import * as billRepository from "@/repositories/billRepository";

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

describe("Billing date helpers & bill run (B5)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("parses valid YYYY-MM months and rejects invalid ones", () => {
    expect(parseBillingMonth("2026-12")?.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(parseBillingMonth("2026-13")).toBeNull();
    expect(parseBillingMonth("2026-00")).toBeNull();
    expect(parseBillingMonth("not-a-month")).toBeNull();
  });

  it("rejects impossible calendar dates like Feb 30", () => {
    expect(parseDateOnly("2026-02-30")).toBeNull();
    expect(parseDateOnly("2026-12-31")?.toISOString()).toBe("2026-12-31T00:00:00.000Z");
    expect(defaultDueDateForMonth("2026-02")).toBe("2026-02-28");
  });

  it("creates bills only for active customers not yet billed in that month", async () => {
    vi.mocked(billRepository.listActiveCustomersWithPlan).mockResolvedValue([
      { id: "cust-1", plan: { monthlyRate: 80 as never } },
      { id: "cust-2", plan: { monthlyRate: 250 as never } },
      { id: "cust-3", plan: { monthlyRate: 80 as never } },
    ]);
    vi.mocked(billRepository.listBilledCustomerIdsForMonth).mockResolvedValue([
      { customerId: "cust-2" },
    ]);
    vi.mocked(billRepository.createBatch).mockResolvedValue({ count: 2 });

    const result = await runMonthlyBillRun("comp-1", "user-1", {
      billingMonth: "2026-12",
      dueDate: "2026-12-31",
    });

    expect(result).toEqual({
      createdCount: 2,
      skippedCount: 1,
      totalActive: 3,
      billingMonth: "2026-12",
    });
    expect(billRepository.createBatch).toHaveBeenCalledWith([
      expect.objectContaining({
        companyId: "comp-1",
        customerId: "cust-1",
        amount: 80,
        status: "UNPAID",
        createdById: "user-1",
      }),
      expect.objectContaining({
        companyId: "comp-1",
        customerId: "cust-3",
        amount: 80,
        status: "UNPAID",
        createdById: "user-1",
      }),
    ]);
  });

  it("skips createBatch when every active customer is already billed", async () => {
    vi.mocked(billRepository.listActiveCustomersWithPlan).mockResolvedValue([
      { id: "cust-1", plan: { monthlyRate: 80 as never } },
    ]);
    vi.mocked(billRepository.listBilledCustomerIdsForMonth).mockResolvedValue([
      { customerId: "cust-1" },
    ]);

    const result = await runMonthlyBillRun("comp-1", "user-1", {
      billingMonth: "2026-12",
      dueDate: "2026-12-31",
    });

    expect(result.createdCount).toBe(0);
    expect(result.skippedCount).toBe(1);
    expect(billRepository.createBatch).not.toHaveBeenCalled();
  });

  it("throws 400 when there are no active customers or invalid dates", async () => {
    vi.mocked(billRepository.listActiveCustomersWithPlan).mockResolvedValue([]);

    await expect(
      runMonthlyBillRun("comp-1", "user-1", {
        billingMonth: "2026-12",
        dueDate: "2026-12-31",
      }),
    ).rejects.toMatchObject({ status: 400 });

    await expect(
      runMonthlyBillRun("comp-1", "user-1", {
        billingMonth: "bad",
        dueDate: "2026-12-31",
      }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("serializes paidAmount and remaining balance accurately", () => {
    const dto = serializeBill({
      id: "bill-1",
      billingMonth: new Date(Date.UTC(2026, 11, 1)),
      dueDate: new Date(Date.UTC(2026, 11, 31)),
      amount: "250.00",
      status: "PART_PAID",
      customer: {
        id: "cust-1",
        name: "Banda Hardware",
        whatsappNumber: "+260970000001",
        area: { id: "area-1", name: "Kabulonga" },
        plan: { name: "Business" },
      },
      payments: [{ amount: "100.00" }, { amount: "50.50" }],
    });

    expect(dto.amount).toBe(250);
    expect(dto.paidAmount).toBe(150.5);
    expect(dto.balance).toBe(99.5);
    expect(dto.billingMonth).toBe("2026-12");
    expect(dto.dueDate).toBe("2026-12-31");
  });
});
