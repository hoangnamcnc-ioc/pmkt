"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireFiscalYearOwnership } from "@/lib/fiscal-year";
import { TaxType, VatDirection } from "@/generated/prisma/enums";

export type ActionFormState = { error: string } | undefined;

const createTransactionSchema = z.object({
  docNumber: z.string().trim().min(1, "Vui lòng nhập số hiệu hóa đơn/chứng từ"),
  docDate: z.iso.date("Ngày không hợp lệ"),
  description: z.string().trim().min(1, "Vui lòng nhập diễn giải"),
  vatAmount: z.coerce.number().positive("Số tiền thuế phải lớn hơn 0"),
});

export async function createVatTransactionAction(
  organizationId: string,
  fiscalYearId: string,
  direction: VatDirection,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const fiscalYear = await requireFiscalYearOwnership(organizationId, fiscalYearId);
  if (!fiscalYear) {
    return { error: "Năm tài chính không hợp lệ" };
  }

  const parsed = createTransactionSchema.safeParse({
    docNumber: formData.get("docNumber"),
    docDate: formData.get("docDate"),
    description: formData.get("description"),
    vatAmount: formData.get("vatAmount"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  await prisma.vatTransaction.create({
    data: {
      fiscalYearId,
      direction,
      docNumber: parsed.data.docNumber,
      docDate: new Date(parsed.data.docDate),
      description: parsed.data.description,
      vatAmount: BigInt(Math.round(parsed.data.vatAmount)),
    },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-thue-gtgt`);
  return undefined;
}

const amountSchema = z.object({
  date: z.iso.date("Ngày không hợp lệ"),
  amount: z.coerce.number().positive("Số tiền phải lớn hơn 0"),
  note: z.string().trim().optional(),
});

export async function recordVatPaymentAction(
  organizationId: string,
  fiscalYearId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const fiscalYear = await requireFiscalYearOwnership(organizationId, fiscalYearId);
  if (!fiscalYear) {
    return { error: "Năm tài chính không hợp lệ" };
  }

  const parsed = amountSchema.safeParse({
    date: formData.get("date"),
    amount: formData.get("amount"),
    note: formData.get("note") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  await prisma.taxPayment.create({
    data: {
      fiscalYearId,
      taxType: TaxType.VAT,
      date: new Date(parsed.data.date),
      amount: BigInt(Math.round(parsed.data.amount)),
      note: parsed.data.note,
    },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-thue-gtgt`);
  return undefined;
}

export async function recordVatRefundAction(
  organizationId: string,
  fiscalYearId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const fiscalYear = await requireFiscalYearOwnership(organizationId, fiscalYearId);
  if (!fiscalYear) {
    return { error: "Năm tài chính không hợp lệ" };
  }

  const parsed = amountSchema.safeParse({
    date: formData.get("date"),
    amount: formData.get("amount"),
    note: formData.get("note") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  await prisma.vatRefund.create({
    data: {
      fiscalYearId,
      date: new Date(parsed.data.date),
      amount: BigInt(Math.round(parsed.data.amount)),
      note: parsed.data.note,
    },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-thue-gtgt`);
  return undefined;
}
