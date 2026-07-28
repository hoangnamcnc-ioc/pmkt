import { NextResponse } from "next/server";
import { requireFiscalYearForApi } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { buildDebtWorkbook } from "@/lib/exports/debt-workbook";
import { buildAttachmentDisposition } from "@/lib/content-disposition";

export async function GET(
  _request: Request,
  {
    params,
  }: { params: Promise<{ organizationId: string; fiscalYearId: string; partnerId: string }> },
) {
  const { organizationId, fiscalYearId, partnerId } = await params;
  const result = await requireFiscalYearForApi(organizationId, fiscalYearId);
  if (!result.ok) return result.response;

  const partner = await prisma.debtPartner.findUnique({ where: { id: partnerId } });
  if (!partner || partner.organizationId !== organizationId) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const buffer = await buildDebtWorkbook(organizationId, fiscalYearId, partnerId);

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": buildAttachmentDisposition(
        `S4a-DNSN-${partner.name}-${result.fiscalYear.label}.xlsx`,
      ),
    },
  });
}
