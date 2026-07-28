import { NextResponse } from "next/server";
import { requireFiscalYearForApi } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { buildDebtPdf } from "@/lib/exports/pdf/debt-pdf";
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

  const buffer = await buildDebtPdf(organizationId, fiscalYearId, partnerId);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": buildAttachmentDisposition(
        `S4a-DNSN-${partner.name}-${result.fiscalYear.label}.pdf`,
      ),
    },
  });
}
