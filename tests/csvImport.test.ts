import { beforeEach, describe, expect, it, vi } from "vitest";
import * as areaRepository from "@/repositories/areaRepository";
import * as customerRepository from "@/repositories/customerRepository";
import * as planRepository from "@/repositories/planRepository";
import { validateCustomerCsv } from "@/services/customerImportService";

vi.mock("@/repositories/areaRepository", () => ({
  listByCompany: vi.fn(),
}));
vi.mock("@/repositories/planRepository", () => ({
  listActiveByCompany: vi.fn(),
}));
vi.mock("@/repositories/customerRepository", () => ({
  listWhatsappNumbers: vi.fn(),
  createMany: vi.fn(),
}));

describe("Customer CSV validation (B3)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(areaRepository.listByCompany).mockResolvedValue([
      {
        id: "area-1",
        companyId: "comp-1",
        name: "Kabulonga",
        zoneCode: "Zone A",
        pickupWindow: "Mon 06:30",
        collectionDay: "MONDAY",
      },
    ]);
    vi.mocked(planRepository.listActiveByCompany).mockResolvedValue([
      {
        id: "plan-1",
        companyId: "comp-1",
        name: "Household",
        monthlyRate: 80 as never,
        isActive: true,
      },
    ]);
    vi.mocked(customerRepository.listWhatsappNumbers).mockResolvedValue([
      { whatsappNumber: "+260979999999" },
    ]);
  });

  it("normalizes valid rows and reports bad numbers, duplicates, and unknown areas", async () => {
    const csv = [
      "name,whatsapp_number,address,area,plan",
      '"Chanda Banda",00260 971 234 567,"Plot 1, Kabulonga",kabulonga,household',
      '"Bad Phone",12345,"Plot 2",Kabulonga,Household',
      '"Duplicate Existing",+260979999999,"Plot 3",Kabulonga,Household',
      '"Unknown Area",+260971111222,"Plot 4",Woodlands,Household',
    ].join("\n");

    const result = await validateCustomerCsv("comp-1", csv);

    expect(result.totalRows).toBe(4);
    expect(result.validCount).toBe(1);
    expect(result.validRows[0]).toEqual({
      name: "Chanda Banda",
      whatsappNumber: "+260971234567",
      address: "Plot 1, Kabulonga",
      areaId: "area-1",
      planId: "plan-1",
      isActive: true,
    });
    expect(result.badRows.map((r) => r.rowNumber)).toEqual([3, 4, 5]);
  });
});
