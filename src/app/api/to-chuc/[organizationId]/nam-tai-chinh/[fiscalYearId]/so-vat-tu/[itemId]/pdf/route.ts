import { NextResponse } from "next/server";
import { requireFiscalYearForApi } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { buildInventoryPdf } from "@/lib/exports/pdf/inventory-pdf";
import { buildAttachmentDisposition } from "@/lib/content-disposition";

export async function GET(
  _request: Request,
  {
    params,
  }: { params: Promise<{ organizationId: string; fiscalYearId: string; itemId: string }> },
) {
  const { organizationId, fiscalYearId, itemId } = await params;
  const result = await requireFiscalYearForApi(organizationId, fiscalYearId);
  if (!result.ok) return result.response;
  if (!result.caseConfig.requiresInventoryLedger) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const item = await prisma.inventoryItem.findUnique({ where: { id: itemId } });
  if (!item || item.organizationId !== organizationId) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const buffer = await buildInventoryPdf(organizationId, fiscalYearId, itemId);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": buildAttachmentDisposition(
        `S2c-DNSN-${item.name}-${result.fiscalYear.label}.pdf`,
      ),
    },
  });
}
