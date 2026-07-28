import { NextResponse } from "next/server";
import { requireFiscalYearForApi } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { buildInventoryWorkbook } from "@/lib/exports/inventory-workbook";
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

  const buffer = await buildInventoryWorkbook(organizationId, fiscalYearId, itemId);

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": buildAttachmentDisposition(
        `S2c-DNSN-${item.name}-${result.fiscalYear.label}.xlsx`,
      ),
    },
  });
}
