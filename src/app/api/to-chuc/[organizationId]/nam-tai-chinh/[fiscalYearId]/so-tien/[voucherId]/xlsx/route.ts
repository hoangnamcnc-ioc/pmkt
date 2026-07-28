import { NextResponse } from "next/server";
import { requireFiscalYearForApi } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { buildCashVoucherWorkbook } from "@/lib/exports/cash-voucher-workbook";
import { buildAttachmentDisposition } from "@/lib/content-disposition";
import { CashVoucherType } from "@/generated/prisma/enums";

const FORM_CODE: Record<CashVoucherType, string> = {
  [CashVoucherType.RECEIPT]: "01-TT",
  [CashVoucherType.PAYMENT]: "02-TT",
};

export async function GET(
  _request: Request,
  {
    params,
  }: { params: Promise<{ organizationId: string; fiscalYearId: string; voucherId: string }> },
) {
  const { organizationId, fiscalYearId, voucherId } = await params;
  const result = await requireFiscalYearForApi(organizationId, fiscalYearId);
  if (!result.ok) return result.response;

  const voucher = await prisma.cashVoucher.findUnique({ where: { id: voucherId } });
  if (!voucher || voucher.fiscalYearId !== fiscalYearId) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const buffer = await buildCashVoucherWorkbook(organizationId, fiscalYearId, voucherId);

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": buildAttachmentDisposition(
        `${FORM_CODE[voucher.type]}-${voucher.voucherNumber}-${result.fiscalYear.label}.xlsx`,
      ),
    },
  });
}
