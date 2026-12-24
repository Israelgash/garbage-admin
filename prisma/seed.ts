import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const AREAS = [
  { name: "Kabulonga", collectionDay: "MONDAY" },
  { name: "Chilenje", collectionDay: "WEDNESDAY" },
  { name: "Matero", collectionDay: "FRIDAY" },
] as const;

const PLANS = [
  { name: "Household", monthlyRate: 80 },
  { name: "Business", monthlyRate: 250 },
];

const FIRST_NAMES = ["Chanda", "Mwila", "Bwalya", "Mutale", "Natasha", "Joseph", "Grace", "Peter", "Mercy", "Kelvin", "Thandiwe", "Brian", "Esther", "Moses", "Precious", "Daniel", "Chipo", "Isaac"];
const LAST_NAMES = ["Banda", "Phiri", "Mulenga", "Tembo", "Zulu", "Mwansa", "Lungu", "Sakala", "Chilufya", "Mumba"];
const BUSINESS_SUFFIXES = ["Traders", "Hardware", "Salon", "Pharmacy", "Grocers"];

async function main() {
  const password = process.env.SEED_USER_PASSWORD;
  if (!password) throw new Error("Set SEED_USER_PASSWORD in .env");

  // Clear old data in dependency order so the seed can be re-run
  await prisma.message.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.bill.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.plan.deleteMany();
  await prisma.area.deleteMany();
  await prisma.user.deleteMany();
  await prisma.company.deleteMany();

  const company = await prisma.company.create({ data: { name: "CleanCity Waste Services" } });

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.createMany({
    data: [
      { companyId: company.id, name: "Admin User", email: "admin@example.com", passwordHash, role: "ADMIN" },
      { companyId: company.id, name: "Finance User", email: "finance@example.com", passwordHash, role: "FINANCE" },
      { companyId: company.id, name: "Operations User", email: "operations@example.com", passwordHash, role: "OPERATIONS" },
    ],
  });

  const areas = [];
  for (const a of AREAS) {
    areas.push(await prisma.area.create({ data: { companyId: company.id, ...a } }));
  }

  const plans = [];
  for (const p of PLANS) {
    plans.push(await prisma.plan.create({ data: { companyId: company.id, ...p } }));
  }
  const [household, business] = plans;

  for (let i = 0; i < 50; i++) {
    const isBusiness = i % 5 === 4; // every 5th customer is a business
    const last = LAST_NAMES[i % LAST_NAMES.length];
    const name = isBusiness
      ? `${last} ${BUSINESS_SUFFIXES[i % BUSINESS_SUFFIXES.length]}`
      : `${FIRST_NAMES[i % FIRST_NAMES.length]} ${last}`;
    const area = areas[i % areas.length];
    const customerCode = `CC-${new Date().getFullYear()}-${String(i + 1).padStart(6, "0")}`;
    await prisma.customer.create({
      data: {
        companyId: company.id,
        customerCode,
        name,
        whatsappNumber: `+2609${String(70000000 + i * 1111).padStart(8, "0")}`,
        address: `Plot ${100 + i}, ${area.name}, Lusaka`,
        areaId: area.id,
        planId: (isBusiness ? business : household).id,
      },
    });
  }

  console.log("Seeded: 1 company, 3 users, 3 areas, 2 plans, 50 customers");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());