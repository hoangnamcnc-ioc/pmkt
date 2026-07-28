import { NextResponse } from "next/server";
import { requireFiscalYearForApi } from "@/lib/api-auth";
import { buildEquityWorkbook } from "@/lib/exports/equity-workbook";
import { buildAttachmentDisposition } from "@/lib/content-disposition";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ organizationId: string; fiscalYearId: string }> },
) {
  const { organizationId, fiscalYearId } = await params;
  const result = await requireFiscalYearForApi(organizationId, fiscalYearId);
  if (!result.ok) return result.response;

  const buffer = await buildEquityWorkbook(organizationId, fiscalYearId);

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": buildAttachmentDisposition(
        `S4d-DNSN-${result.fiscalYear.label}.xlsx`,
      ),
    },
  });
}
