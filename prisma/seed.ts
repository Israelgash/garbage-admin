import "dotenv/config";
import crypto from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const FIRST_NAMES = [
  "Amara",
  "Chanda",
  "Mwila",
  "Bwalya",
  "Mutale",
  "Natasha",
  "Joseph",
  "Grace",
  "Peter",
  "Mercy",
  "Kelvin",
  "Thandiwe",
  "Brian",
  "Esther",
  "Moses",
  "Precious",
  "Daniel",
  "Chipo",
  "Isaac",
  "Lombe",
  "Chisomo",
  "Kabwe",
];

const LAST_NAMES = [
  "Okafor",
  "Banda",
  "Phiri",
  "Mulenga",
  "Tembo",
  "Zulu",
  "Mwansa",
  "Lungu",
  "Sakala",
  "Chilufya",
  "Mumba",
  "Sichone",
];

const BUSINESS_NAMES = [
  "Midtown Clinic",
  "Eastbank Grocers",
  "Kabulonga Pharmacy",
  "Central Hardware",
  "Lusaka Medical Hub",
  "Industrial Bottlers",
  "Apex Bakery",
  "Copperbelt Logistics",
  "Manda Traders",
  "Zambezi Cold Storage",
  "Victoria Dental Care",
  "Capital Auto Spares",
];

const STREETS_BY_ZONE = [
  ["Cairo Road", "Independence Ave", "Los Angeles Blvd", "Addis Ababa Dr", "Church Road"],
  ["Great East Road", "Thabo Mbeki Rd", "Bishops Road", "Leopards Hill Rd", "Twin Palm Rd"],
  ["Lumumba Road", "Mungwi Road", "Kafue Road", "Buyantanshi Rd", "Nampundwe Rd"],
];

async function main() {
  const password = process.env.SEED_USER_PASSWORD;
  if (!password) throw new Error("Set SEED_USER_PASSWORD in .env");

  await prisma.serviceRequest.deleteMany();
  await prisma.routeStop.deleteMany();
  await prisma.truck.deleteMany();
  await prisma.message.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.bill.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.plan.deleteMany();
  await prisma.area.deleteMany();
  await prisma.user.deleteMany();
  await prisma.company.deleteMany();

  const company = await prisma.company.create({
    data: { name: "EasyClean Municipal & Commercial Waste" },
  });

  const passwordHash = await bcrypt.hash(password, 10);
  const adminUser = await prisma.user.create({
    data: {
      companyId: company.id,
      name: "Grace N.",
      email: "admin@example.com",
      passwordHash,
      role: "ADMIN",
    },
  });
  const financeUser = await prisma.user.create({
    data: {
      companyId: company.id,
      name: "Mutale K.",
      email: "finance@example.com",
      passwordHash,
      role: "FINANCE",
    },
  });
  const opsUser = await prisma.user.create({
    data: {
      companyId: company.id,
      name: "Chanda M.",
      email: "operations@example.com",
      passwordHash,
      role: "OPERATIONS",
    },
  });

  const zoneA = await prisma.area.create({
    data: {
      companyId: company.id,
      name: "Zone A — Midtown",
      zoneCode: "Zone A",
      collectionDay: "TUESDAY",
      pickupWindow: "Tue & Fri · 06:30 – 09:30",
    },
  });
  const zoneB = await prisma.area.create({
    data: {
      companyId: company.id,
      name: "Zone B — Eastbank",
      zoneCode: "Zone B",
      collectionDay: "WEDNESDAY",
      pickupWindow: "Wed & Sat · 07:00 – 10:30",
    },
  });
  const zoneC = await prisma.area.create({
    data: {
      companyId: company.id,
      name: "Zone C — Industrial",
      zoneCode: "Zone C",
      collectionDay: "THURSDAY",
      pickupWindow: "Thu & Mon · 05:30 – 09:00",
    },
  });
  const zones = [zoneA, zoneB, zoneC];

  const householdPlan = await prisma.plan.create({
    data: { companyId: company.id, name: "Household", monthlyRate: 350 },
  });
  const businessPlan = await prisma.plan.create({
    data: { companyId: company.id, name: "Business", monthlyRate: 900 },
  });
  const commercialPlan = await prisma.plan.create({
    data: { companyId: company.id, name: "Commercial & Clinic", monthlyRate: 2400 },
  });

  // 148 active accounts: 112 Household (K 350/mo) + 36 Business & Clinic (K 900–2,400/mo)
  const customersPayload: {
    id: string;
    companyId: string;
    name: string;
    whatsappNumber: string;
    address: string;
    areaId: string;
    planId: string;
    isActive: boolean;
    optedOut: boolean;
  }[] = [];

  for (let i = 0; i < 148; i += 1) {
    const isBusiness = i >= 112;
    const isLargeCommercial = i >= 134;
    const zoneIndex = i === 0 ? 0 : i % 3;
    const zone = zones[zoneIndex];
    const streetList = STREETS_BY_ZONE[zoneIndex];
    const street = streetList[i % streetList.length];

    let name: string;
    if (i === 0) {
      name = "Amara Okafor";
    } else if (isBusiness) {
      const base = BUSINESS_NAMES[(i - 112) % BUSINESS_NAMES.length];
      const suffix = Math.floor((i - 112) / BUSINESS_NAMES.length);
      name = suffix > 0 ? `${base} #${suffix + 1}` : base;
    } else {
      const first = FIRST_NAMES[(i + 1) % FIRST_NAMES.length];
      const last = LAST_NAMES[(i + 2) % LAST_NAMES.length];
      name = `${first} ${last}`;
    }

    const planId = !isBusiness
      ? householdPlan.id
      : isLargeCommercial
        ? commercialPlan.id
        : businessPlan.id;

    customersPayload.push({
      id: crypto.randomUUID(),
      companyId: company.id,
      name,
      whatsappNumber: `+2609${String(71000000 + i * 7919).slice(0, 8)}`,
      address: `Plot ${12 + i}, ${street}`,
      areaId: zone.id,
      planId,
      isActive: true,
      optedOut: i === 29 || i === 88, // 146 / 148 opted in = 98.6%
    });
  }

  await prisma.customer.createMany({ data: customersPayload });

  // December 2026 billing month (UTC) + due dates within 5 days for 18 unpaid bills
  const now = new Date();
  const billingMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const dueInThreeDays = new Date(todayUtc.getTime() + 3 * 86_400_000);
  const dueInFiveDays = new Date(todayUtc.getTime() + 5 * 86_400_000);
  const dueLater = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));

  const billsPayload: {
    id: string;
    companyId: string;
    customerId: string;
    billingMonth: Date;
    amount: number;
    dueDate: Date;
    status: "PAID" | "PART_PAID" | "UNPAID";
    createdById: string;
  }[] = [];

  const paymentsPayload: {
    companyId: string;
    billId: string;
    amount: number;
    method: "MOBILE_MONEY" | "BANK" | "CASH";
    reference: string;
    paidAt: Date;
    recordedById: string;
  }[] = [];

  for (let i = 0; i < customersPayload.length; i += 1) {
    const c = customersPayload[i];
    const rate =
      c.planId === householdPlan.id
        ? 350
        : c.planId === businessPlan.id
          ? 900
          : 2400;

    // 119 Paid, 8 Part paid, 21 Unpaid (18 of the unpaid/part-paid due within 5 days)
    let status: "PAID" | "PART_PAID" | "UNPAID" = "PAID";
    let dueDate = dueLater;
    if (i >= 119 && i < 127) {
      status = "PART_PAID";
      dueDate = i < 124 ? dueInThreeDays : dueInFiveDays;
    } else if (i >= 127) {
      status = "UNPAID";
      dueDate = i < 140 ? dueInThreeDays : i < 145 ? dueInFiveDays : dueLater;
    }

    const billId = crypto.randomUUID();
    billsPayload.push({
      id: billId,
      companyId: company.id,
      customerId: c.id,
      billingMonth,
      amount: rate,
      dueDate,
      status,
      createdById: adminUser.id,
    });

    if (status === "PAID") {
      const method: "MOBILE_MONEY" | "BANK" | "CASH" =
        i % 10 < 6 ? "MOBILE_MONEY" : i % 10 < 8 ? "BANK" : "CASH";
      paymentsPayload.push({
        companyId: company.id,
        billId,
        amount: rate,
        method,
        reference:
          method === "MOBILE_MONEY"
            ? `MM-${20480 + i}`
            : method === "BANK"
              ? `BNK-${7700 + i}`
              : `CSH-${3300 + i}`,
        paidAt: new Date(todayUtc.getTime() - (i % 12) * 86_400_000),
        recordedById: i % 2 === 0 ? financeUser.id : adminUser.id,
      });
    } else if (status === "PART_PAID") {
      const partAmount = Math.round(rate * 0.5);
      paymentsPayload.push({
        companyId: company.id,
        billId,
        amount: partAmount,
        method: "MOBILE_MONEY",
        reference: `MM-${29900 + i}`,
        paidAt: new Date(todayUtc.getTime() - 2 * 86_400_000),
        recordedById: financeUser.id,
      });
    }
  }

  await prisma.bill.createMany({ data: billsPayload });
  await prisma.payment.createMany({ data: paymentsPayload });

  // Fleet & Route Stops (3 active trucks, 96 / 148 stops completed represented across trucks)
  const truck1 = await prisma.truck.create({
    data: {
      companyId: company.id,
      areaId: zoneA.id,
      code: "TRK-01",
      driverName: "Bwalya Zulu",
      plateNumber: "BAC 4821 ZM",
      capacityPct: 74,
      status: "ON_TRACK",
      etaLabel: "09:15 finish",
      distanceKm: 42.6,
      fuelSavedZmw: 460,
      optimized: true,
    },
  });
  const truck2 = await prisma.truck.create({
    data: {
      companyId: company.id,
      areaId: zoneB.id,
      code: "TRK-02",
      driverName: "Kelvin Phiri",
      plateNumber: "BAD 1094 ZM",
      capacityPct: 86,
      status: "DELAYED",
      etaLabel: "+22 min (traffic)",
      distanceKm: 51.4,
      fuelSavedZmw: 380,
      optimized: false,
    },
  });
  const truck3 = await prisma.truck.create({
    data: {
      companyId: company.id,
      areaId: zoneC.id,
      code: "TRK-03",
      driverName: "Moses Tembo",
      plateNumber: "BAE 7730 ZM",
      capacityPct: 62,
      status: "ON_TRACK",
      etaLabel: "08:50 finish",
      distanceKm: 48.8,
      fuelSavedZmw: 580,
      optimized: true,
    },
  });

  const zoneACustomers = customersPayload.filter((c) => c.areaId === zoneA.id);
  const zoneBCustomers = customersPayload.filter((c) => c.areaId === zoneB.id);
  const zoneCCustomers = customersPayload.filter((c) => c.areaId === zoneC.id);

  const stopsPayload: {
    companyId: string;
    truckId: string;
    customerId: string | null;
    sequence: number;
    label: string;
    street: string;
    timeWindow: string;
    loadKg: number;
    status: "COLLECTED" | "NEXT_STOP" | "QUEUED";
  }[] = [];

  const buildStops = (
    truckId: string,
    zoneCustomers: typeof customersPayload,
    collectedCount: number,
    baseHour: number,
  ) => {
    zoneCustomers.forEach((cust, idx) => {
      const hour = baseHour + Math.floor(idx / 16);
      const min = (idx % 4) * 15;
      const timeLabel = `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
      const status: "COLLECTED" | "NEXT_STOP" | "QUEUED" =
        idx < collectedCount
          ? "COLLECTED"
          : idx === collectedCount
            ? "NEXT_STOP"
            : "QUEUED";

      stopsPayload.push({
        companyId: company.id,
        truckId,
        customerId: cust.id,
        sequence: idx + 1,
        label: cust.name,
        street: cust.address,
        timeWindow: timeLabel,
        loadKg: cust.planId === householdPlan.id ? 35 : 140,
        status,
      });
    });
  };

  // Total collected stops = 38 + 26 + 32 = 96 / 148
  buildStops(truck1.id, zoneACustomers, 38, 6);
  buildStops(truck2.id, zoneBCustomers, 26, 7);
  buildStops(truck3.id, zoneCCustomers, 32, 5);

  await prisma.routeStop.createMany({ data: stopsPayload });

  // WhatsApp dispatch history (W5, W6, W7, W8)
  const batchBills = crypto.randomUUID();
  const batchDelay = crypto.randomUUID();
  const batchDue = crypto.randomUUID();

  const messagesPayload: {
    companyId: string;
    customerId: string;
    areaId: string;
    billId: string | null;
    batchId: string;
    type: "BILLS_READY" | "DUE_REMINDER" | "COLLECTION_COMING" | "COLLECTION_MISSED";
    templateName: string;
    templateParams: string[];
    status: "QUEUED" | "SENT" | "DELIVERED" | "READ" | "FAILED";
    providerMessageId: string | null;
    attempts: number;
    sentAt: Date | null;
    createdById: string;
  }[] = [];

  for (let i = 0; i < 20; i += 1) {
    const cust = customersPayload[i];
    messagesPayload.push({
      companyId: company.id,
      customerId: cust.id,
      areaId: cust.areaId,
      billId: billsPayload[i].id,
      batchId: batchBills,
      type: "BILLS_READY",
      templateName: "bills_ready",
      templateParams: [cust.name, "December 2026", "K 350.00", "2026-12-31"],
      status: i === 19 ? "DELIVERED" : "READ",
      providerMessageId: `wamid.seed.ready.${i}`,
      attempts: 1,
      sentAt: new Date(todayUtc.getTime() - 4 * 86_400_000),
      createdById: adminUser.id,
    });
  }

  for (let i = 0; i < 12; i += 1) {
    const cust = zoneBCustomers[i];
    messagesPayload.push({
      companyId: company.id,
      customerId: cust.id,
      areaId: zoneB.id,
      billId: null,
      batchId: batchDelay,
      type: "COLLECTION_MISSED",
      templateName: "missed_pickup",
      templateParams: [cust.name, zoneB.name, "Today 11:00"],
      status: i < 10 ? "READ" : "DELIVERED",
      providerMessageId: `wamid.seed.delay.${i}`,
      attempts: 1,
      sentAt: new Date(todayUtc.getTime() - 3600_000),
      createdById: opsUser.id,
    });
  }

  for (let i = 119; i < 125; i += 1) {
    const cust = customersPayload[i];
    messagesPayload.push({
      companyId: company.id,
      customerId: cust.id,
      areaId: cust.areaId,
      billId: billsPayload[i].id,
      batchId: batchDue,
      type: "DUE_REMINDER",
      templateName: "due_in_5_days",
      templateParams: [cust.name, "K 175.00", "2026-12-26"],
      status: "DELIVERED",
      providerMessageId: `wamid.seed.due.${i}`,
      attempts: 1,
      sentAt: new Date(todayUtc.getTime() - 7200_000),
      createdById: adminUser.id,
    });
  }

  await prisma.message.createMany({ data: messagesPayload });

  // Resident service requests (Amara Okafor + other residents)
  const amara = customersPayload[0];
  await prisma.serviceRequest.createMany({
    data: [
      {
        companyId: company.id,
        customerId: amara.id,
        areaId: zoneA.id,
        type: "EXTRA_PICKUP",
        address: amara.address,
        preferredDate: "2026-12-27",
        driverNotes: "2 extra garden waste bags beside main gate.",
        status: "SCHEDULED",
      },
      {
        companyId: company.id,
        customerId: amara.id,
        areaId: zoneA.id,
        type: "DAMAGED_BIN",
        address: amara.address,
        preferredDate: "2026-12-18",
        driverNotes: "Lid hinge cracked during Tuesday pickup.",
        status: "COMPLETED",
      },
      {
        companyId: company.id,
        customerId: zoneBCustomers[1].id,
        areaId: zoneB.id,
        type: "MISSED_PICKUP",
        address: zoneBCustomers[1].address,
        preferredDate: "2026-12-23",
        driverNotes: "Gate was locked at 07:10; reopened now.",
        status: "OPEN",
      },
    ],
  });

  console.log(
    "Seeded EasyClean: 1 company, 3 staff, 3 zones, 3 plans, 148 customers, 148 bills, 3 trucks, 148 stops, 38 WhatsApp logs, 3 service requests.",
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
