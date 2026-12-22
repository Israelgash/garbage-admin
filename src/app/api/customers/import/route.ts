import { NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { AppError } from "@/lib/errors";
import { CUSTOMER_EDIT_ROLES, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";
import { importCustomerCsv } from "@/services/customerImportService";

export async function POST(request: Request) {
  try {
    const session = await requireSession(ROUTES.customers, CUSTOMER_EDIT_ROLES);
    const contentType = request.headers.get("content-type") ?? "";

    let csvText = "";
    let commit = false;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      const rawCommit = formData.get("commit");
      commit = rawCommit === "true";
      if (file instanceof File) {
        csvText = await file.text();
      }
    } else {
      const body = (await request.json().catch(() => null)) as {
        csvText?: unknown;
        commit?: unknown;
      } | null;
      csvText = typeof body?.csvText === "string" ? body.csvText : "";
      commit = body?.commit === true;
    }

    if (!csvText.trim()) {
      throw new AppError(STRINGS.customers.import.errors.emptyFile, 400);
    }

    const result = await importCustomerCsv(session.companyId, csvText, commit);
    return NextResponse.json(result, { status: commit ? 201 : 200 });
  } catch (error) {
    return errorResponse(error);
  }
}
