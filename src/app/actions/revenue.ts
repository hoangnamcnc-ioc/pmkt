"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireFiscalYearOwnership } from "@/lib/fiscal-year";
import { resolveAccountingCase } from "@/lib/accounting-case";
import { TaxType } from "@/generated/prisma/enums";

export type ActionFormState = { error: string } | undefined;

function optionalRateField(fieldLabel: string) {
  return z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (!v || v.trim() === "") return null;
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0 || n > 100) {
        ctx.addIssue({ code: "custom", message: `${fieldLabel} phải là số từ 0 đến 100` });
        return z.NEVER;
      }
      return n;
    });
}

const createCategorySchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên nhóm"),
  vatRatePercent: optionalRateField("Tỷ lệ % GTGT"),
  citRatePercent: optionalRateField("Tỷ lệ % TNDN"),
});

export async function createRevenueCategoryAction(
  organizationId: string,
  fiscalYearId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const fiscalYear = await requireFiscalYearOwnership(organizationId, fiscalYearId);
  if (!fiscalYear) {
    return { error: "Năm tài chính không hợp lệ" };
  }
  if (resolveAccountingCase(fiscalYear.vatMethod, fiscalYear.citMethod).article === 8) {
    return { error: "Điều 8 không dùng Sổ doanh thu — nhập qua Sổ chi tiết doanh thu, chi phí" };
  }

  const parsed = createCategorySchema.safeParse({
    name: formData.get("name"),
    vatRatePercent: formData.get("vatRatePercent") || undefined,
    citRatePercent: formData.get("citRatePercent") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const duplicate = await prisma.revenueCategory.findFirst({
    where: { fiscalYearId, name: { equals: parsed.data.name, mode: "insensitive" } },
  });
  if (duplicate) {
    return { error: "Đã tồn tại nhóm hàng hóa/dịch vụ với tên này trong năm tài chính" };
  }

  const count = await prisma.revenueCategory.count({ where: { fiscalYearId } });

  await prisma.revenueCategory.create({
    data: {
      fiscalYearId,
      name: parsed.data.name,
      vatRatePercent: parsed.data.vatRatePercent,
      citRatePercent: parsed.data.citRatePercent,
      sortOrder: count,
    },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-doanh-thu/danh-muc`);
  return undefined;
}

const createEntrySchema = z.object({
  categoryId: z.string().min(1, "Vui lòng chọn nhóm hàng hóa/dịch vụ"),
  docNumber: z.string().trim().min(1, "Vui lòng nhập số hiệu hóa đơn/chứng từ"),
  docDate: z.iso.date("Ngày chứng từ không hợp lệ"),
  description: z.string().trim().min(1, "Vui lòng nhập diễn giải"),
  amount: z.coerce.number().positive("Số tiền phải lớn hơn 0"),
});

export async function createRevenueEntryAction(
  organizationId: string,
  fiscalYearId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const fiscalYear = await requireFiscalYearOwnership(organizationId, fiscalYearId);
  if (!fiscalYear) {
    return { error: "Năm tài chính không hợp lệ" };
  }
  if (resolveAccountingCase(fiscalYear.vatMethod, fiscalYear.citMethod).article === 8) {
    return { error: "Điều 8 không dùng Sổ doanh thu — nhập qua Sổ chi tiết doanh thu, chi phí" };
  }

  const parsed = createEntrySchema.safeParse({
    categoryId: formData.get("categoryId"),
    docNumber: formData.get("docNumber"),
    docDate: formData.get("docDate"),
    description: formData.get("description"),
    amount: formData.get("amount"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const category = await prisma.revenueCategory.findUnique({
    where: { id: parsed.data.categoryId },
  });

  if (!category || category.fiscalYearId !== fiscalYearId) {
    return { error: "Nhóm hàng hóa/dịch vụ không hợp lệ" };
  }

  const amount = Math.round(parsed.data.amount);
  const vatAmount = Math.round((amount * (category.vatRatePercent ?? 0)) / 100);
  const citAmount = Math.round((amount * (category.citRatePercent ?? 0)) / 100);

  await prisma.revenueEntry.create({
    data: {
      fiscalYearId,
      categoryId: category.id,
      docNumber: parsed.data.docNumber,
      docDate: new Date(parsed.data.docDate),
      description: parsed.data.description,
      amount: BigInt(amount),
      vatAmount: BigInt(vatAmount),
      citAmount: BigInt(citAmount),
    },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-doanh-thu`);
  return undefined;
}

const recordTaxPaymentSchema = z.object({
  taxType: z.enum(TaxType),
  date: z.iso.date("Ngày nộp không hợp lệ"),
  amount: z.coerce.number().positive("Số tiền phải lớn hơn 0"),
  note: z.string().trim().optional(),
});

export async function recordTaxPaymentAction(
  organizationId: string,
  fiscalYearId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const fiscalYear = await requireFiscalYearOwnership(organizationId, fiscalYearId);
  if (!fiscalYear) {
    return { error: "Năm tài chính không hợp lệ" };
  }

  const parsed = recordTaxPaymentSchema.safeParse({
    taxType: formData.get("taxType"),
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
      taxType: parsed.data.taxType,
      date: new Date(parsed.data.date),
      amount: BigInt(Math.round(parsed.data.amount)),
      note: parsed.data.note,
    },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-doanh-thu/nop-thue`);
  return undefined;
}
