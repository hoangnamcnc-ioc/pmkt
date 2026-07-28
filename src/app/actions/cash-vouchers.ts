"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireFiscalYearOwnership } from "@/lib/fiscal-year";
import { nextVoucherNumber } from "@/lib/voucher-numbering";
import { CashAccount, CashVoucherType } from "@/generated/prisma/enums";

export type ActionFormState = { error: string } | undefined;

const VOUCHER_PREFIX: Record<CashVoucherType, string> = {
  [CashVoucherType.RECEIPT]: "PT",
  [CashVoucherType.PAYMENT]: "PC",
};

const createCashVoucherSchema = z.object({
  account: z.enum(CashAccount),
  date: z.iso.date("Ngày không hợp lệ"),
  counterparty: z.string().trim().min(1, "Vui lòng nhập họ tên/đơn vị"),
  reason: z.string().trim().min(1, "Vui lòng nhập lý do"),
  amount: z.coerce.number().positive("Số tiền phải lớn hơn 0"),
  note: z.string().trim().optional(),
});

export async function createCashVoucherAction(
  organizationId: string,
  fiscalYearId: string,
  type: CashVoucherType,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const fiscalYear = await requireFiscalYearOwnership(organizationId, fiscalYearId);
  if (!fiscalYear) {
    return { error: "Năm tài chính không hợp lệ" };
  }

  const parsed = createCashVoucherSchema.safeParse({
    account: formData.get("account"),
    date: formData.get("date"),
    counterparty: formData.get("counterparty"),
    reason: formData.get("reason"),
    amount: formData.get("amount"),
    note: formData.get("note") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const existingCount = await prisma.cashVoucher.count({ where: { fiscalYearId, type } });
  const voucherNumber = nextVoucherNumber(VOUCHER_PREFIX[type], existingCount);

  await prisma.cashVoucher.create({
    data: {
      fiscalYearId,
      type,
      account: parsed.data.account,
      voucherNumber,
      date: new Date(parsed.data.date),
      counterparty: parsed.data.counterparty,
      reason: parsed.data.reason,
      amount: BigInt(Math.round(parsed.data.amount)),
      note: parsed.data.note,
    },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-tien`);
  return undefined;
}

const openingBalanceSchema = z.object({
  account: z.enum(CashAccount),
  amount: z.coerce.number().nonnegative("Số tiền không hợp lệ"),
});

export async function setCashOpeningBalanceAction(
  organizationId: string,
  fiscalYearId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const fiscalYear = await requireFiscalYearOwnership(organizationId, fiscalYearId);
  if (!fiscalYear) {
    return { error: "Năm tài chính không hợp lệ" };
  }

  const parsed = openingBalanceSchema.safeParse({
    account: formData.get("account"),
    amount: formData.get("amount"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  await prisma.cashOpeningBalance.upsert({
    where: {
      fiscalYearId_account: { fiscalYearId, account: parsed.data.account },
    },
    create: {
      fiscalYearId,
      account: parsed.data.account,
      amount: BigInt(Math.round(parsed.data.amount)),
    },
    update: { amount: BigInt(Math.round(parsed.data.amount)) },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-tien`);
  return undefined;
}
