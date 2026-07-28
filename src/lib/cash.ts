import "server-only";
import { prisma } from "@/lib/db";
import { CashVoucherType } from "@/generated/prisma/enums";

/** Tổng số dư tiền (tiền mặt + tiền gửi) cuối kỳ, dùng cho Báo cáo tình hình tài chính (Mã 110). */
export async function getCashBalance(fiscalYearId: string): Promise<number> {
  const [openingBalances, vouchers] = await Promise.all([
    prisma.cashOpeningBalance.findMany({ where: { fiscalYearId } }),
    prisma.cashVoucher.findMany({ where: { fiscalYearId } }),
  ]);
  const opening = openingBalances.reduce((s, b) => s + Number(b.amount), 0);
  const totalIn = vouchers
    .filter((v) => v.type === CashVoucherType.RECEIPT)
    .reduce((s, v) => s + Number(v.amount), 0);
  const totalOut = vouchers
    .filter((v) => v.type === CashVoucherType.PAYMENT)
    .reduce((s, v) => s + Number(v.amount), 0);
  return opening + totalIn - totalOut;
}
