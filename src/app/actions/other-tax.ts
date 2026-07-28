"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireFiscalYearOwnership } from "@/lib/fiscal-year";

export type ActionFormState = { error: string } | undefined;

const createEntrySchema = z.object({
  date: z.iso.date("Ngày không hợp lệ"),
  taxLabel: z.string().trim().min(1, "Vui lòng nhập loại thuế"),
  taxBase: z.coerce.number().nonnegative().optional(),
  amount: z.coerce.number().positive("Số thuế phải lớn hơn 0"),
  note: z.string().trim().optional(),
});

export async function createOtherTaxEntryAction(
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
    date: formData.get("date"),
    taxLabel: formData.get("taxLabel"),
    taxBase: formData.get("taxBase") || undefined,
    amount: formData.get("amount"),
    note: formData.get("note") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  await prisma.otherTaxEntry.create({
    data: {
      fiscalYearId,
      date: new Date(parsed.data.date),
      taxLabel: parsed.data.taxLabel,
      taxBase:
        parsed.data.taxBase !== undefined ? BigInt(Math.round(parsed.data.taxBase)) : null,
      amount: BigInt(Math.round(parsed.data.amount)),
      note: parsed.data.note,
    },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-thue-khac`);
  return undefined;
}
