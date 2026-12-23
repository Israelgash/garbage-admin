import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { getFleetOverview, optimizeCompanyRoutes } from "@/services/fleetService";
import { createResidentServiceRequest } from "@/services/portalService";

vi.mock("@/lib/db", () => ({
  db: {
    area: { findMany: vi.fn(), findUnique: vi.fn() },
    truck: { findMany: vi.fn(), update: vi.fn() },
    serviceRequest: { create: vi.fn() },
    $transaction: vi.fn(),
  },
}));

describe("EasyClean Fleet & Resident Portal (Areas / Portal)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("computes fleet stops completed, distance, and fuel savings", async () => {
    vi.mocked(db.area.findMany).mockResolvedValue([
      {
        id: "a1",
        companyId: "c1",
        name: "Zone A — Midtown",
        zoneCode: "Zone A",
        pickupWindow: "Tue & Fri · 06:30 – 09:30",
        collectionDay: "TUESDAY",
      },
    ]);
    vi.mocked(db.truck.findMany).mockResolvedValue([
      {
        id: "t1",
        companyId: "c1",
        areaId: "a1",
        code: "TRK-01",
        driverName: "Bwalya Zulu",
        plateNumber: "BAC 4821 ZM",
        capacityPct: 74,
        status: "ON_TRACK",
        etaLabel: "09:15 finish",
        distanceKm: "42.6" as never,
        fuelSavedZmw: "460" as never,
        optimized: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        area: {
          id: "a1",
          name: "Zone A — Midtown",
          zoneCode: "Zone A",
          pickupWindow: "Tue & Fri · 06:30 – 09:30",
        },
        stops: [
          {
            id: "s1",
            companyId: "c1",
            truckId: "t1",
            customerId: "cust1",
            sequence: 1,
            label: "Amara Okafor",
            street: "Plot 12, Cairo Road",
            timeWindow: "06:30",
            loadKg: 35,
            status: "COLLECTED",
          },
          {
            id: "s2",
            companyId: "c1",
            truckId: "t1",
            customerId: "cust2",
            sequence: 2,
            label: "Chanda Banda",
            street: "Plot 14, Cairo Road",
            timeWindow: "06:45",
            loadKg: 35,
            status: "NEXT_STOP",
          },
        ],
      } as never,
    ]);

    const result = await getFleetOverview("c1");

    expect(result.summary.activeTrucks).toBe(1);
    expect(result.summary.stopsCompleted).toBe(1);
    expect(result.summary.stopsTotal).toBe(2);
    expect(result.summary.totalDistanceKm).toBe(42.6);
    expect(result.summary.totalFuelSavedZmw).toBe(460);
  });

  it("optimizes delayed routes and updates savings", async () => {
    vi.mocked(db.truck.findMany)
      .mockResolvedValueOnce([
        {
          id: "t2",
          companyId: "c1",
          areaId: "a2",
          code: "TRK-02",
          driverName: "Kelvin Phiri",
          plateNumber: "BAD 1094 ZM",
          capacityPct: 86,
          status: "DELAYED",
          etaLabel: "+22 min",
          distanceKm: "50" as never,
          fuelSavedZmw: "200" as never,
          optimized: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ])
      .mockResolvedValueOnce([]);
    vi.mocked(db.area.findMany).mockResolvedValue([]);
    vi.mocked(db.$transaction).mockImplementation(async (fn) => {
      const tx = {
        truck: { update: vi.fn().mockResolvedValue({}) },
      };
      await fn(tx as never);
      expect(tx.truck.update).toHaveBeenCalledWith({
        where: { id: "t2" },
        data: {
          optimized: true,
          status: "ON_TRACK",
          etaLabel: "On schedule (rebalanced)",
          distanceKm: 44,
          fuelSavedZmw: 385,
        },
      });
    });

    await optimizeCompanyRoutes("c1");
  });

  it("validates and creates resident portal service requests", async () => {
    await expect(
      createResidentServiceRequest({
        type: "INVALID",
        areaId: "a1",
        address: "Plot 1",
        preferredDate: "2026-12-26",
      }),
    ).rejects.toMatchObject({ status: 400 });

    vi.mocked(db.area.findUnique).mockResolvedValue({
      id: "a1",
      companyId: "c1",
    } as never);
    vi.mocked(db.serviceRequest.create).mockResolvedValue({
      id: "req-1",
      companyId: "c1",
      customerId: null,
      areaId: "a1",
      type: "MISSED_PICKUP",
      address: "Plot 12, Cairo Road",
      preferredDate: "2026-12-26",
      driverNotes: "Gate open",
      status: "OPEN",
      createdAt: new Date(),
    });

    const created = await createResidentServiceRequest({
      areaId: "a1",
      type: "MISSED_PICKUP",
      address: "Plot 12, Cairo Road",
      preferredDate: "2026-12-26",
      driverNotes: "Gate open",
    });

    expect(created.id).toBe("req-1");
    expect(db.serviceRequest.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        companyId: "c1",
        areaId: "a1",
        type: "MISSED_PICKUP",
        status: "OPEN",
      }),
    });
  });
});
