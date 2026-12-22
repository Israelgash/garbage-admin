import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BillStatus } from "@/generated/prisma/enums";
import * as paymentRepository from "@/repositories/paymentRepository";
import { recordPayment } from "@/services/paymentService";

vi.mock("@/repositories/paymentRepository", () => ({
  listByCompany: vi.fn(),
  listOpenBills: vi.fn(),
  createPaymentAndUpdateBill: vi.fn(),
}));

describe("Payments recording & status transitions (B6)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function mockTransactionWithBill(billAmount: number, existingPaid: number) {
    vi.mocked(paymentRepository.createPaymentAndUpdateBill).mockImplementation(
      async (params) => {
        const { nextStatus } = params.computeNextStatus(billAmount, existingPaid);
        return {
          payment: {
            id: "pay-1",
            companyId: params.companyId,
            billId: params.billId,
            amount: params.amount as never,
            method: params.method,
            reference: params.reference,
            paidAt: params.paidAt,
            recordedById: params.recordedById,
            createdAt: new Date(),
          },
          customerName: "Chanda Banda",
          billStatus: nextStatus as BillStatus,
        };
      },
    );
  }

  it("marks bill as PART_PAID on partial payment", async () => {
    mockTransactionWithBill(80, 0);

    const result = await recordPayment("comp-1", "user-1", {
      billId: "bill-1",
      amount: 30,
      method: "CASH",
      reference: "RCP-101",
      paidAt: "2026-12-20",
    });

    expect(result).toEqual({
      id: "pay-1",
      amount: 30,
      customerName: "Chanda Banda",
      billStatus: "PART_PAID",
    });
  });

  it("marks bill as PAID when final remaining balance is paid", async () => {
    mockTransactionWithBill(80, 30);

    const result = await recordPayment("comp-1", "user-1", {
      billId: "bill-1",
      amount: 50,
      method: "MOBILE_MONEY",
      reference: "MTN-8821",
      paidAt: "2026-12-21",
    });

    expect(result.billStatus).toBe("PAID");
  });

  it("rejects overpayment above remaining balance", async () => {
    mockTransactionWithBill(80, 30);

    await expect(
      recordPayment("comp-1", "user-1", {
        billId: "bill-1",
        amount: 55,
        method: "BANK",
        paidAt: "2026-12-21",
      }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("rejects payments on an already paid bill", async () => {
    mockTransactionWithBill(80, 80);

    await expect(
      recordPayment("comp-1", "user-1", {
        billId: "bill-1",
        amount: 10,
        method: "CASH",
      }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("validates amount, payment method, date, and missing bill", async () => {
    await expect(
      recordPayment("comp-1", "user-1", { billId: "bill-1", amount: 0, method: "CASH" }),
    ).rejects.toMatchObject({ status: 400 });

    await expect(
      recordPayment("comp-1", "user-1", { billId: "bill-1", amount: 20, method: "CRYPTO" }),
    ).rejects.toMatchObject({ status: 400 });

    await expect(
      recordPayment("comp-1", "user-1", {
        billId: "bill-1",
        amount: 20,
        method: "CASH",
        paidAt: "2026-02-31",
      }),
    ).rejects.toMatchObject({ status: 400 });

    vi.mocked(paymentRepository.createPaymentAndUpdateBill).mockResolvedValue(null);
    await expect(
      recordPayment("comp-1", "user-1", { billId: "missing", amount: 20, method: "CASH" }),
    ).rejects.toMatchObject({ status: 404 });
  });
});
