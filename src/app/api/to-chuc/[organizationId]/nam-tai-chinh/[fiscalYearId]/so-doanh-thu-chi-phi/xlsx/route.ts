import { NextResponse } from "next/server";
import { requireFiscalYearForApi } from "@/lib/api-auth";
import { buildRevenueExpenseWorkbook } from "@/lib/exports/revenue-expense-workbook";
import { buildAttachmentDisposition } from "@/lib/content-disposition";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ organizationId: string; fiscalYearId: string }> },
) {
  const { organizationId, fiscalYearId } = await params;
  const result = await requireFiscalYearForApi(organizationId, fiscalYearId);
  if (!result.ok) return result.response;
  if (!result.caseConfig.requiresRevenueExpenseLedger) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const buffer = await buildRevenueExpenseWorkbook(organizationId, fiscalYearId);

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": buildAttachmentDisposition(
        `S2b-DNSN-${result.fiscalYear.label}.xlsx`,
      ),
    },
  });
}
