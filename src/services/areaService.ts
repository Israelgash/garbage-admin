import { AppError } from "@/lib/errors";
import { STRINGS } from "@/lib/strings";
import { isWeekday, type Weekday } from "@/lib/weekdays";
import * as areaRepository from "@/repositories/areaRepository";

const NAME_MAX_LENGTH = 60;

// Business rules for areas: check the input, keep names unique per company.
function parseAreaInput(input: unknown): { name: string; collectionDay: Weekday } {
  const data = (input ?? {}) as { name?: unknown; collectionDay?: unknown };
  const name = typeof data.name === "string" ? data.name.trim() : "";

  if (!name) throw new AppError(STRINGS.areas.errors.nameRequired, 400);
  if (name.length > NAME_MAX_LENGTH) throw new AppError(STRINGS.areas.errors.nameTooLong, 400);
  if (!isWeekday(data.collectionDay)) throw new AppError(STRINGS.areas.errors.dayInvalid, 400);

  return { name, collectionDay: data.collectionDay };
}

export function listAreas(companyId: string) {
  return areaRepository.listByCompany(companyId);
}

export async function createArea(companyId: string, input: unknown) {
  const data = parseAreaInput(input);
  const sameName = await areaRepository.findByName(companyId, data.name);
  if (sameName) throw new AppError(STRINGS.areas.errors.duplicate, 409);
  return areaRepository.create(companyId, data);
}

export async function updateArea(companyId: string, id: string, input: unknown) {
  const data = parseAreaInput(input);
  const existing = await areaRepository.findById(companyId, id);
  if (!existing) throw new AppError(STRINGS.areas.errors.notFound, 404);

  const sameName = await areaRepository.findByName(companyId, data.name);
  if (sameName && sameName.id !== id) throw new AppError(STRINGS.areas.errors.duplicate, 409);
  return areaRepository.update(id, data);
}
