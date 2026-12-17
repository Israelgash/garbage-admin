import { AppError } from "@/lib/errors";
import { roundMoney } from "@/lib/money";
import { STRINGS } from "@/lib/strings";
import * as planRepository from "@/repositories/planRepository";

const NAME_MAX_LENGTH = 60;
const MAX_RATE = 1_000_000;

export type PlanDto = {
  id: string;
  name: string;
  monthlyRate: number;
  isActive: boolean;
};

function serializePlan(plan: {
  id: string;
  name: string;
  monthlyRate: unknown;
  isActive: boolean;
}): PlanDto {
  return {
    id: plan.id,
    name: plan.name,
    monthlyRate: Number(plan.monthlyRate),
    isActive: plan.isActive,
  };
}

function parsePlanInput(input: unknown): planRepository.PlanData {
  const data = (input ?? {}) as Record<string, unknown>;
  const errors = STRINGS.plans.errors;

  const name = typeof data.name === "string" ? data.name.trim() : "";
  if (!name) throw new AppError(errors.nameRequired, 400);
  if (name.length > NAME_MAX_LENGTH) throw new AppError(errors.nameTooLong, 400);

  const rawRate =
    typeof data.monthlyRate === "number"
      ? data.monthlyRate
      : typeof data.monthlyRate === "string"
        ? Number(data.monthlyRate.trim())
        : Number.NaN;
  if (!Number.isFinite(rawRate) || rawRate <= 0 || rawRate > MAX_RATE) {
    throw new AppError(errors.rateInvalid, 400);
  }

  const isActive = typeof data.isActive === "boolean" ? data.isActive : true;
  return { name, monthlyRate: roundMoney(rawRate), isActive };
}

export async function listPlans(companyId: string): Promise<PlanDto[]> {
  const plans = await planRepository.listByCompany(companyId);
  return plans.map(serializePlan);
}

export async function createPlan(companyId: string, input: unknown): Promise<PlanDto> {
  const data = parsePlanInput(input);
  const sameName = await planRepository.findByName(companyId, data.name);
  if (sameName) throw new AppError(STRINGS.plans.errors.duplicate, 409);
  const created = await planRepository.create(companyId, data);
  return serializePlan(created);
}

export async function updatePlan(companyId: string, id: string, input: unknown): Promise<PlanDto> {
  const existing = await planRepository.findById(companyId, id);
  if (!existing) throw new AppError(STRINGS.plans.errors.notFound, 404);

  const data = parsePlanInput(input);
  const sameName = await planRepository.findByName(companyId, data.name);
  if (sameName && sameName.id !== id) throw new AppError(STRINGS.plans.errors.duplicate, 409);

  const updated = await planRepository.update(id, data);
  return serializePlan(updated);
}
