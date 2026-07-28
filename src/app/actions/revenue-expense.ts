"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireFiscalYearOwnership } from "@/lib/fiscal-year";
import { RevenueExpenseEntryType, ExpenseCategory } from "@/generated/prisma/enums";

export type ActionFormState = { error: string } | undefined;

const createEntrySchema = z
  .object({
    type: z.enum(RevenueExpenseEntryType),
    expenseCategory: z.string().optional(),
    docNumber: z.string().trim().min(1, "Vui lòng nhập số hiệu hóa đơn/chứng từ"),
    docDate: z.iso.date("Ngày không hợp lệ"),
    description: z.string().trim().min(1, "Vui lòng nhập diễn giải"),
    amount: z.coerce.number().positive("Số tiền phải lớn hơn 0"),
  })
  .refine(
    (data) =>
      data.type === RevenueExpenseEntryType.REVENUE ||
      Object.values(ExpenseCategory).includes(data.expenseCategory as ExpenseCategory),
    { message: "Vui lòng chọn nhóm chi phí", path: ["expenseCategory"] },
  );

export async function createRevenueExpenseEntryAction(
  organizationId: string,
  fiscalYearId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const fiscalYear = await requireFiscalYearOwnership(organizationId, fiscalYearId);
  if (!fiscalYear) {
    return { error: "Năm tài chính không hợp lệ" };
  }

  const parsed = createEntrySchema.safeParse({
    type: formData.get("type"),
    expenseCategory: formData.get("expenseCategory") || undefined,
    docNumber: formData.get("docNumber"),
    docDate: formData.get("docDate"),
    description: formData.get("description"),
    amount: formData.get("amount"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  await prisma.revenueExpenseEntry.create({
    data: {
      fiscalYearId,
      type: parsed.data.type,
      expenseCategory:
        parsed.data.type === RevenueExpenseEntryType.EXPENSE
          ? (parsed.data.expenseCategory as ExpenseCategory)
          : null,
      docNumber: parsed.data.docNumber,
      docDate: new Date(parsed.data.docDate),
      description: parsed.data.description,
      amount: BigInt(Math.round(parsed.data.amount)),
    },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-doanh-thu-chi-phi`);
  return undefined;
}

const setCitRateSchema = z.object({
  citRatePercent: z.coerce.number().min(0).max(100),
});

export async function setCitRateAction(
  organizationId: string,
  fiscalYearId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const fiscalYear = await requireFiscalYearOwnership(organizationId, fiscalYearId);
  if (!fiscalYear) {
    return { error: "Năm tài chính không hợp lệ" };
  }

  const parsed = setCitRateSchema.safeParse({
    citRatePercent: formData.get("citRatePercent"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  await prisma.fiscalYear.update({
    where: { id: fiscalYearId },
    data: { citRatePercent: parsed.data.citRatePercent },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-doanh-thu-chi-phi`);
  return undefined;
}
