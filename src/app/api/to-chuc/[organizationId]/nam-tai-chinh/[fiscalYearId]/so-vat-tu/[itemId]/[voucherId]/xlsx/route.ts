import { NextResponse } from "next/server";
import { requireFiscalYearForApi } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { buildInventoryVoucherWorkbook } from "@/lib/exports/inventory-voucher-workbook";
import { buildAttachmentDisposition } from "@/lib/content-disposition";
import { InventoryVoucherType } from "@/generated/prisma/enums";

const FORM_CODE: Record<InventoryVoucherType, string> = {
  [InventoryVoucherType.IN]: "01-VT",
  [InventoryVoucherType.OUT]: "02-VT",
};

export async function GET(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{
      organizationId: string;
      fiscalYearId: string;
      itemId: string;
      voucherId: string;
    }>;
  },
) {
  const { organizationId, fiscalYearId, itemId, voucherId } = await params;
  const result = await requireFiscalYearForApi(organizationId, fiscalYearId);
  if (!result.ok) return result.response;

  const item = await prisma.inventoryItem.findUnique({ where: { id: itemId } });
  if (!item || item.organizationId !== organizationId) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const voucher = await prisma.inventoryVoucher.findUnique({ where: { id: voucherId } });
  if (!voucher || voucher.fiscalYearId !== fiscalYearId || voucher.inventoryItemId !== itemId) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const buffer = await buildInventoryVoucherWorkbook(organizationId, fiscalYearId, voucherId);

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": buildAttachmentDisposition(
        `${FORM_CODE[voucher.type]}-${voucher.voucherNumber}-${result.fiscalYear.label}.xlsx`,
      ),
    },
  });
}
