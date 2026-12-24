import { parseCsv } from "@/lib/csv";
import { generateCustomerCode } from "@/lib/customerCode";
import { AppError } from "@/lib/errors";
import { normalizeWhatsappNumber } from "@/lib/phone";
import { STRINGS } from "@/lib/strings";
import * as areaRepository from "@/repositories/areaRepository";
import * as customerRepository from "@/repositories/customerRepository";
import * as planRepository from "@/repositories/planRepository";

const MAX_IMPORT_ROWS = 1000;
const NAME_MAX_LENGTH = 100;
const ADDRESS_MAX_LENGTH = 200;

export type BadCsvRow = {
  rowNumber: number;
  name: string;
  whatsappNumber: string;
  address: string;
  area: string;
  plan: string;
  errors: string[];
};

export type CsvValidationResult = {
  totalRows: number;
  validCount: number;
  badRows: BadCsvRow[];
  validRows: (customerRepository.CustomerData & { customerCode: string })[];
};

function normalizeHeader(header: string): string {
  return header.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

function findColumnIndex(headers: string[], aliases: string[]): number {
  return headers.findIndex((h) => aliases.includes(h));
}

export async function validateCustomerCsv(
  companyId: string,
  csvText: string,
): Promise<CsvValidationResult> {
  const importErrors = STRINGS.customers.import.errors;
  const fieldErrors = STRINGS.customers.errors;

  const rows = parseCsv(csvText);
  if (rows.length < 2) {
    throw new AppError(importErrors.emptyFile, 400);
  }

  const dataRows = rows.slice(1);
  if (dataRows.length > MAX_IMPORT_ROWS) {
    throw new AppError(importErrors.tooManyRows, 400);
  }

  const normalizedHeaders = rows[0].map(normalizeHeader);
  const nameIdx = findColumnIndex(normalizedHeaders, ["name", "customername"]);
  const phoneIdx = findColumnIndex(normalizedHeaders, [
    "whatsappnumber",
    "whatsapp",
    "phone",
    "phonenumber",
    "mobile",
  ]);
  const addressIdx = findColumnIndex(normalizedHeaders, ["address", "plot", "location"]);
  const areaIdx = findColumnIndex(normalizedHeaders, ["area", "areaname"]);
  const planIdx = findColumnIndex(normalizedHeaders, ["plan", "planname"]);

  const missing: string[] = [];
  if (nameIdx === -1) missing.push("name");
  if (phoneIdx === -1) missing.push("whatsapp_number");
  if (addressIdx === -1) missing.push("address");
  if (areaIdx === -1) missing.push("area");
  if (planIdx === -1) missing.push("plan");
  if (missing.length > 0) {
    throw new AppError(importErrors.missingHeaders(missing), 400);
  }

  const [areas, plans, existingCustomers] = await Promise.all([
    areaRepository.listByCompany(companyId),
    planRepository.listActiveByCompany(companyId),
    customerRepository.listWhatsappNumbers(companyId),
  ]);

  const areaByName = new Map(areas.map((a) => [a.name.trim().toLowerCase(), a.id]));
  const planByName = new Map(plans.map((p) => [p.name.trim().toLowerCase(), p.id]));
  const existingNumbers = new Set(existingCustomers.map((c) => c.whatsappNumber));
  const seenInCsv = new Set<string>();

  const validRows: (customerRepository.CustomerData & { customerCode: string })[] = [];
  const badRows: BadCsvRow[] = [];

  for (let i = 0; i < dataRows.length; i += 1) {
    const raw = dataRows[i];
    const rowNumber = i + 2; // 1-indexed spreadsheet row (row 1 is header)

    const name = (raw[nameIdx] ?? "").trim();
    const rawNumber = (raw[phoneIdx] ?? "").trim();
    const address = (raw[addressIdx] ?? "").trim();
    const areaName = (raw[areaIdx] ?? "").trim();
    const planName = (raw[planIdx] ?? "").trim();

    const rowErrors: string[] = [];

    if (!name) rowErrors.push(fieldErrors.nameRequired);
    else if (name.length > NAME_MAX_LENGTH) rowErrors.push(fieldErrors.nameTooLong);

    const normalizedNumber = normalizeWhatsappNumber(rawNumber);
    if (!normalizedNumber) {
      rowErrors.push(fieldErrors.numberInvalid);
    } else {
      if (existingNumbers.has(normalizedNumber)) {
        rowErrors.push(importErrors.alreadyExists);
      } else if (seenInCsv.has(normalizedNumber)) {
        rowErrors.push(importErrors.duplicateInCsv);
      }
      seenInCsv.add(normalizedNumber);
    }

    if (!address) rowErrors.push(fieldErrors.addressRequired);
    else if (address.length > ADDRESS_MAX_LENGTH) rowErrors.push(fieldErrors.addressTooLong);

    const areaId = areaByName.get(areaName.toLowerCase());
    if (!areaId) rowErrors.push(importErrors.unknownArea(areaName));

    const planId = planByName.get(planName.toLowerCase());
    if (!planId) rowErrors.push(importErrors.unknownPlan(planName));

    if (rowErrors.length > 0 || !normalizedNumber || !areaId || !planId) {
      badRows.push({
        rowNumber,
        name,
        whatsappNumber: rawNumber,
        address,
        area: areaName,
        plan: planName,
        errors: rowErrors,
      });
    } else {
      validRows.push({
        name,
        whatsappNumber: normalizedNumber,
        address,
        areaId,
        planId,
        isActive: true,
        customerCode: "", // placeholder; assigned at import commit time
      });
    }
  }

  return {
    totalRows: dataRows.length,
    validCount: validRows.length,
    badRows,
    validRows,
  };
}

export async function importCustomerCsv(
  companyId: string,
  csvText: string,
  commit: boolean,
) {
  const result = await validateCustomerCsv(companyId, csvText);

  if (!commit) {
    return {
      totalRows: result.totalRows,
      validCount: result.validCount,
      badRows: result.badRows,
      importedCount: 0,
    };
  }

  let importedCount = 0;
  if (result.validRows.length > 0) {
    const rowsWithCodes = [];
    for (const row of result.validRows) {
      rowsWithCodes.push({ ...row, customerCode: await generateCustomerCode() });
    }
    const created = await customerRepository.createMany(companyId, rowsWithCodes);
    importedCount = created.count;
  }

  return {
    totalRows: result.totalRows,
    validCount: result.validCount,
    badRows: result.badRows,
    importedCount,
  };
}
