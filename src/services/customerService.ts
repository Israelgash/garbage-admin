import { AppError } from "@/lib/errors";
import { generateCustomerCode } from "@/lib/customerCode";
import { normalizeWhatsappNumber } from "@/lib/phone";
import { STRINGS } from "@/lib/strings";
import * as areaRepository from "@/repositories/areaRepository";
import * as customerRepository from "@/repositories/customerRepository";
import * as planRepository from "@/repositories/planRepository";

const NAME_MAX_LENGTH = 100;
const ADDRESS_MAX_LENGTH = 200;
const STATUSES = ["active", "inactive", "all"] as const;

export type CustomerQuery = { q: string; areaId: string; status: string };

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

// Business rules for customers: clean and check the input, make sure the
// area and plan belong to this company.
async function parseCustomerInput(
  companyId: string,
  input: unknown,
): Promise<customerRepository.CustomerData> {
  const data = (input ?? {}) as Record<string, unknown>;
  const errors = STRINGS.customers.errors;

  const name = text(data.name);
  if (!name) throw new AppError(errors.nameRequired, 400);
  if (name.length > NAME_MAX_LENGTH) throw new AppError(errors.nameTooLong, 400);

  const whatsappNumber = normalizeWhatsappNumber(text(data.whatsappNumber));
  if (!whatsappNumber) throw new AppError(errors.numberInvalid, 400);

  const address = text(data.address);
  if (!address) throw new AppError(errors.addressRequired, 400);
  if (address.length > ADDRESS_MAX_LENGTH) throw new AppError(errors.addressTooLong, 400);

  const areaId = text(data.areaId);
  const area = areaId ? await areaRepository.findById(companyId, areaId) : null;
  if (!area) throw new AppError(errors.areaInvalid, 400);

  const planId = text(data.planId);
  const plan = planId ? await planRepository.findById(companyId, planId) : null;
  if (!plan) throw new AppError(errors.planInvalid, 400);

  const isActive = typeof data.isActive === "boolean" ? data.isActive : true;
  const optedOut = typeof data.optedOut === "boolean" ? data.optedOut : undefined;

  return {
    name,
    whatsappNumber,
    address,
    areaId,
    planId,
    isActive,
    ...(optedOut !== undefined ? { optedOut } : {}),
  };
}

export function listCustomers(companyId: string, query: CustomerQuery) {
  const status = (STATUSES as readonly string[]).includes(query.status)
    ? (query.status as (typeof STATUSES)[number])
    : "active";
  return customerRepository.search(companyId, {
    q: query.q.trim(),
    areaId: query.areaId,
    status,
  });
}

export async function getCustomerOptions(companyId: string) {
  const [areas, plans] = await Promise.all([
    areaRepository.listByCompany(companyId),
    planRepository.listActiveByCompany(companyId),
  ]);
  return {
    areas: areas.map((area) => ({ id: area.id, name: area.name })),
    plans: plans.map((plan) => ({ id: plan.id, name: plan.name })),
  };
}

export async function createCustomer(companyId: string, input: unknown) {
  const data = await parseCustomerInput(companyId, input);
  const customerCode = await generateCustomerCode();
  return customerRepository.create(companyId, { ...data, customerCode });
}

export async function updateCustomer(companyId: string, id: string, input: unknown) {
  const existing = await customerRepository.findById(companyId, id);
  if (!existing) throw new AppError(STRINGS.customers.errors.notFound, 404);
  const data = await parseCustomerInput(companyId, input);
  return customerRepository.update(id, data);
}
