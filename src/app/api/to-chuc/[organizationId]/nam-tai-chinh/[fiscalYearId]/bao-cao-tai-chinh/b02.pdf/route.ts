import { NextResponse } from "next/server";
import { requireFiscalYearForApi } from "@/lib/api-auth";
import { buildIncomeStatementPdf } from "@/lib/exports/pdf/income-statement-pdf";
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

  const buffer = await buildIncomeStatementPdf(organizationId, fiscalYearId);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": buildAttachmentDisposition(
        `B02-DNSN-${result.fiscalYear.label}.pdf`,
      ),
    },
  });
}
