import { NextResponse } from "next/server";
import { requireFiscalYearForApi } from "@/lib/api-auth";
import { buildRevenueLedgerWorkbook } from "@/lib/exports/revenue-ledger-workbook";
import { buildAttachmentDisposition } from "@/lib/content-disposition";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ organizationId: string; fiscalYearId: string }> },
) {
  const { organizationId, fiscalYearId } = await params;
  const result = await requireFiscalYearForApi(organizationId, fiscalYearId);
  if (!result.ok) return result.response;
  if (result.caseConfig.article === 8) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const buffer = await buildRevenueLedgerWorkbook(organizationId, fiscalYearId);

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": buildAttachmentDisposition(
        `${result.caseConfig.revenueLedgerForm}-${result.fiscalYear.label}.xlsx`,
      ),
    },
  });
}
