import { db } from "@/lib/db";
import { roundMoney } from "@/lib/money";

export type FleetStopDto = {
  id: string;
  sequence: number;
  label: string;
  street: string;
  timeWindow: string;
  loadKg: number;
  status: "COLLECTED" | "NEXT_STOP" | "QUEUED";
};

export type FleetTruckDto = {
  id: string;
  code: string;
  driverName: string;
  plateNumber: string;
  capacityPct: number;
  status: "ON_TRACK" | "DELAYED" | "COMPLETED";
  etaLabel: string;
  distanceKm: number;
  fuelSavedZmw: number;
  optimized: boolean;
  areaId: string;
  areaName: string;
  zoneCode: string;
  pickupWindow: string;
  stopsDone: number;
  stopsTotal: number;
  stops: FleetStopDto[];
};

export async function getFleetOverview(companyId: string, areaId?: string) {
  const [areas, trucks] = await Promise.all([
    db.area.findMany({
      where: { companyId },
      orderBy: { name: "asc" },
    }),
    db.truck.findMany({
      where: {
        companyId,
        ...(areaId ? { areaId } : {}),
      },
      include: {
        area: {
          select: { id: true, name: true, zoneCode: true, pickupWindow: true },
        },
        stops: {
          orderBy: { sequence: "asc" },
        },
      },
      orderBy: { code: "asc" },
    }),
  ]);

  const truckDtos: FleetTruckDto[] = trucks.map((truck) => {
    const stopsDone = truck.stops.filter((s) => s.status === "COLLECTED").length;
    return {
      id: truck.id,
      code: truck.code,
      driverName: truck.driverName,
      plateNumber: truck.plateNumber,
      capacityPct: truck.capacityPct,
      status: truck.status,
      etaLabel: truck.etaLabel,
      distanceKm: Number(truck.distanceKm),
      fuelSavedZmw: Number(truck.fuelSavedZmw),
      optimized: truck.optimized,
      areaId: truck.area.id,
      areaName: truck.area.name,
      zoneCode: truck.area.zoneCode ?? truck.area.name,
      pickupWindow: truck.area.pickupWindow ?? "",
      stopsDone,
      stopsTotal: truck.stops.length,
      stops: truck.stops.map((stop) => ({
        id: stop.id,
        sequence: stop.sequence,
        label: stop.label,
        street: stop.street,
        timeWindow: stop.timeWindow,
        loadKg: stop.loadKg,
        status: stop.status,
      })),
    };
  });

  const activeTrucks = truckDtos.length;
  const stopsCompleted = truckDtos.reduce((sum, t) => sum + t.stopsDone, 0);
  const stopsTotal = truckDtos.reduce((sum, t) => sum + t.stopsTotal, 0);
  const totalDistanceKm = roundMoney(
    truckDtos.reduce((sum, t) => sum + t.distanceKm, 0),
  );
  const totalFuelSavedZmw = roundMoney(
    truckDtos.reduce((sum, t) => sum + t.fuelSavedZmw, 0),
  );
  const baselineDistanceKm = roundMoney(
    totalDistanceKm > 0 ? totalDistanceKm / 0.858 : 0,
  );
  const distanceReductionPct =
    baselineDistanceKm > 0
      ? roundMoney(((baselineDistanceKm - totalDistanceKm) / baselineDistanceKm) * 100)
      : 0;

  const hasDelayed = truckDtos.some((t) => !t.optimized || t.status === "DELAYED");
  const suggestions = [
    {
      id: "rebalance-eastbank",
      title: "Rebalance 4 Eastbank stops",
      description:
        "Shift 4 outer Great East Road stops from TRK-02 to TRK-03 to clear the 22 min bottleneck.",
      savingsZmw: 185,
      applied: !hasDelayed,
    },
    {
      id: "reorder-zone-a",
      title: "Reorder Zone A loop",
      description:
        "Sequence Independence Ave before Cairo Road ahead of 07:30 commuter traffic.",
      savingsZmw: 95,
      applied: truckDtos.every((t) => t.optimized),
    },
  ];

  return {
    areas: areas.map((a) => ({
      id: a.id,
      name: a.name,
      zoneCode: a.zoneCode ?? a.name,
      pickupWindow: a.pickupWindow ?? "",
      collectionDay: a.collectionDay,
    })),
    summary: {
      activeTrucks,
      totalTrucks: activeTrucks,
      stopsCompleted,
      stopsTotal,
      totalDistanceKm,
      baselineDistanceKm,
      distanceReductionPct,
      totalFuelSavedZmw,
    },
    trucks: truckDtos,
    suggestions,
  };
}

export async function optimizeCompanyRoutes(companyId: string) {
  const trucks = await db.truck.findMany({
    where: { companyId },
    orderBy: { code: "asc" },
  });

  await db.$transaction(async (tx) => {
    for (const truck of trucks) {
      const currentDist = Number(truck.distanceKm);
      const nextDist = truck.optimized ? currentDist : roundMoney(currentDist * 0.88);
      const nextSaved = truck.optimized
        ? Number(truck.fuelSavedZmw)
        : roundMoney(Number(truck.fuelSavedZmw) + 185);

      await tx.truck.update({
        where: { id: truck.id },
        data: {
          optimized: true,
          status: "ON_TRACK",
          etaLabel: truck.status === "DELAYED" ? "On schedule (rebalanced)" : truck.etaLabel,
          distanceKm: nextDist,
          fuelSavedZmw: nextSaved,
        },
      });
    }
  });

  return getFleetOverview(companyId);
}
