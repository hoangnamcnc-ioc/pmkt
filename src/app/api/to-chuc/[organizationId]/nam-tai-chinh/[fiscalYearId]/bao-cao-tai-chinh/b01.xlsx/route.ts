import { NextResponse } from "next/server";
import { requireFiscalYearForApi } from "@/lib/api-auth";
import { buildFinancialPositionWorkbook } from "@/lib/exports/financial-position-workbook";
import { buildAttachmentDisposition } from "@/lib/content-disposition";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ organizationId: string; fiscalYearId: string }> },
) {
  const { organizationId, fiscalYearId } = await params;
  const result = await requireFiscalYearForApi(organizationId, fiscalYearId);
  if (!result.ok) return result.response;
  if (!result.caseConfig.financialStatementsRequired) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const buffer = await buildFinancialPositionWorkbook(organizationId, fiscalYearId);

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": buildAttachmentDisposition(
        `B01-DNSN-${result.fiscalYear.label}.xlsx`,
      ),
    },
  });
}
