import { NextRequest, NextResponse } from "next/server";
import { errorResponse, requireSession } from "@/lib/apiHelpers";
import { ROUTES } from "@/lib/roles";
import { buildFinanceCsv, getFinanceReport } from "@/services/financeService";

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(ROUTES.finance);
    const params = request.nextUrl.searchParams;
    const month = params.get("month") ?? "";
    const areaId = params.get("areaId") ?? "";
    const bucket = params.get("bucket") ?? "all";
    const format = params.get("format") ?? "json";

    const report = await getFinanceReport(session.companyId, { month, areaId, bucket });

    if (format === "csv") {
      const csv = buildFinanceCsv(report.bills);
      const suffix = month || "all-months";
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="finance-${suffix}.csv"`,
        },
      });
    }

    return NextResponse.json(report);
  } catch (error) {
    return errorResponse(error);
  }
}
