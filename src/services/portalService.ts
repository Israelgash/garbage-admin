import type { ServiceRequestType } from "@/generated/prisma/enums";
import { formatDateOnly, formatMonthLabel } from "@/lib/dates";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { roundMoney } from "@/lib/money";

const VALID_TYPES: ServiceRequestType[] = [
  "MISSED_PICKUP",
  "BULK_WASTE",
  "DAMAGED_BIN",
  "EXTRA_PICKUP",
];

function buildWeeklyStrip(collectionDay: string, pickupWindow: string | null) {
  const windowTime = pickupWindow?.match(/\d{2}:\d{2}/)?.[0] ?? "06:30";
  const secondaryMap: Record<string, string> = {
    MONDAY: "THURSDAY",
    TUESDAY: "FRIDAY",
    WEDNESDAY: "SATURDAY",
    THURSDAY: "MONDAY",
    FRIDAY: "TUESDAY",
    SATURDAY: "WEDNESDAY",
    SUNDAY: "WEDNESDAY",
  };
  const primary = collectionDay;
  const secondary = secondaryMap[primary] ?? "FRIDAY";

  const days = [
    { key: "MONDAY", short: "Mon" },
    { key: "TUESDAY", short: "Tue" },
    { key: "WEDNESDAY", short: "Wed" },
    { key: "THURSDAY", short: "Thu" },
    { key: "FRIDAY", short: "Fri" },
    { key: "SATURDAY", short: "Sat" },
  ];

  return days.map((d) => ({
    key: d.key,
    short: d.short,
    scheduled: d.key === primary || d.key === secondary,
    timeLabel: d.key === primary || d.key === secondary ? windowTime : "—",
    isPrimary: d.key === primary,
  }));
}

export async function getResidentPortalData(params?: {
  customerId?: string;
  areaId?: string;
}) {
  const company = await db.company.findFirst({
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true },
  });
  if (!company) {
    return null;
  }

  const [areas, sampleResidents] = await Promise.all([
    db.area.findMany({
      where: { companyId: company.id },
      include: {
        trucks: {
          select: { code: true, driverName: true, status: true, etaLabel: true },
        },
      },
      orderBy: { name: "asc" },
    }),
    db.customer.findMany({
      where: { companyId: company.id, isActive: true },
      include: {
        area: {
          select: {
            id: true,
            name: true,
            zoneCode: true,
            collectionDay: true,
            pickupWindow: true,
          },
        },
        plan: { select: { name: true, monthlyRate: true } },
      },
      orderBy: { createdAt: "asc" },
      take: 10,
    }),
  ]);

  const resident =
    (params?.customerId
      ? sampleResidents.find((r) => r.id === params.customerId)
      : undefined) ??
    sampleResidents.find((r) => r.name === "Amara Okafor") ??
    sampleResidents[0] ??
    null;

  const selectedArea =
    (params?.areaId ? areas.find((a) => a.id === params.areaId) : undefined) ??
    (resident ? areas.find((a) => a.id === resident.areaId) : undefined) ??
    areas[0] ??
    null;

  const [bills, requests, notices] = await Promise.all([
    resident
      ? db.bill.findMany({
          where: { companyId: company.id, customerId: resident.id },
          include: { payments: { select: { amount: true, method: true, paidAt: true } } },
          orderBy: { billingMonth: "desc" },
          take: 6,
        })
      : Promise.resolve([]),
    db.serviceRequest.findMany({
      where: {
        companyId: company.id,
        ...(resident ? { OR: [{ customerId: resident.id }, { areaId: selectedArea?.id }] } : {}),
      },
      include: {
        area: { select: { name: true, zoneCode: true } },
        customer: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    db.message.findMany({
      where: {
        companyId: company.id,
        ...(selectedArea ? { areaId: selectedArea.id } : {}),
        type: { in: ["COLLECTION_COMING", "COLLECTION_MISSED"] },
      },
      select: {
        id: true,
        type: true,
        batchId: true,
        createdAt: true,
        area: { select: { name: true, zoneCode: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  const seenBatches = new Set<string>();
  const areaNotices = notices
    .filter((n) => {
      const key = n.batchId ?? n.id;
      if (seenBatches.has(key)) return false;
      seenBatches.add(key);
      return true;
    })
    .slice(0, 5)
    .map((n) => ({
      id: n.id,
      type: n.type,
      areaName: n.area?.zoneCode ?? n.area?.name ?? "All zones",
      createdAt: n.createdAt.toISOString(),
      message:
        n.type === "COLLECTION_MISSED"
          ? "Route delay notice issued — updated pickup crew en route."
          : "Scheduled collection notice sent to zone residents.",
    }));

  return {
    companyName: company.name,
    resident: resident
      ? {
          id: resident.id,
          name: resident.name,
          address: resident.address,
          whatsappNumber: resident.whatsappNumber,
          areaId: resident.areaId,
          areaName: resident.area.name,
          zoneCode: resident.area.zoneCode ?? resident.area.name,
          planName: resident.plan.name,
          monthlyRate: Number(resident.plan.monthlyRate),
        }
      : null,
    sampleResidents: sampleResidents.map((r) => ({
      id: r.id,
      name: r.name,
      zoneCode: r.area.zoneCode ?? r.area.name,
      planName: r.plan.name,
    })),
    areas: areas.map((a) => ({
      id: a.id,
      name: a.name,
      zoneCode: a.zoneCode ?? a.name,
      collectionDay: a.collectionDay,
      pickupWindow: a.pickupWindow ?? "",
      truck: a.trucks[0] ?? null,
    })),
    selectedArea: selectedArea
      ? {
          id: selectedArea.id,
          name: selectedArea.name,
          zoneCode: selectedArea.zoneCode ?? selectedArea.name,
          collectionDay: selectedArea.collectionDay,
          pickupWindow: selectedArea.pickupWindow ?? "",
          truck: selectedArea.trucks[0] ?? null,
          weeklyStrip: buildWeeklyStrip(
            selectedArea.collectionDay,
            selectedArea.pickupWindow,
          ),
        }
      : null,
    bills: bills.map((b) => {
      const amount = roundMoney(Number(b.amount));
      const paid = roundMoney(b.payments.reduce((s, p) => s + Number(p.amount), 0));
      return {
        id: b.id,
        monthKey: b.billingMonth.toISOString().slice(0, 7),
        monthLabel: formatMonthLabel(b.billingMonth.toISOString().slice(0, 7)),
        dueDate: formatDateOnly(b.dueDate),
        amount,
        paidAmount: paid,
        balance: roundMoney(Math.max(0, amount - paid)),
        status: b.status,
      };
    }),
    requests: requests.map((req) => ({
      id: req.id,
      type: req.type,
      address: req.address,
      preferredDate: req.preferredDate,
      driverNotes: req.driverNotes ?? "",
      status: req.status,
      areaName: req.area.zoneCode ?? req.area.name,
      residentName: req.customer?.name ?? "Resident",
      createdAt: req.createdAt.toISOString(),
    })),
    areaNotices,
  };
}

export async function createResidentServiceRequest(input: unknown) {
  const data = (input ?? {}) as Record<string, unknown>;
  const type = typeof data.type === "string" ? data.type : "";
  if (!VALID_TYPES.includes(type as ServiceRequestType)) {
    throw new AppError("Choose a valid request type.", 400);
  }

  const areaId = typeof data.areaId === "string" ? data.areaId.trim() : "";
  const address = typeof data.address === "string" ? data.address.trim() : "";
  const preferredDate =
    typeof data.preferredDate === "string" ? data.preferredDate.trim() : "";
  const driverNotes =
    typeof data.driverNotes === "string" && data.driverNotes.trim()
      ? data.driverNotes.trim()
      : null;
  const customerId =
    typeof data.customerId === "string" && data.customerId.trim()
      ? data.customerId.trim()
      : null;

  if (!areaId) throw new AppError("Select a collection zone.", 400);
  if (!address) throw new AppError("Enter your street address.", 400);
  if (!preferredDate) throw new AppError("Choose a preferred date.", 400);

  const area = await db.area.findUnique({
    where: { id: areaId },
    select: { id: true, companyId: true },
  });
  if (!area) throw new AppError("Selected zone was not found.", 404);

  return db.serviceRequest.create({
    data: {
      companyId: area.companyId,
      customerId,
      areaId: area.id,
      type: type as ServiceRequestType,
      address,
      preferredDate,
      driverNotes,
      status: "OPEN",
    },
  });
}
