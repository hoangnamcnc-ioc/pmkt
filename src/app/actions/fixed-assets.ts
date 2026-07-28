"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireMembership } from "@/lib/auth";

export type ActionFormState = { error: string } | undefined;

const createAssetSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên tài sản cố định"),
  putIntoUseDate: z.iso.date("Ngày đưa vào sử dụng không hợp lệ"),
  originalCost: z.coerce.number().positive("Nguyên giá phải lớn hơn 0"),
  annualDepreciationRatePercent: z.coerce
    .number()
    .positive("Tỷ lệ khấu hao phải lớn hơn 0")
    .max(100, "Tỷ lệ khấu hao không hợp lệ"),
});

export async function createFixedAssetAction(
  organizationId: string,
  fiscalYearId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  await requireMembership(organizationId);

  const parsed = createAssetSchema.safeParse({
    name: formData.get("name"),
    putIntoUseDate: formData.get("putIntoUseDate"),
    originalCost: formData.get("originalCost"),
    annualDepreciationRatePercent: formData.get("annualDepreciationRatePercent"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  await prisma.fixedAsset.create({
    data: {
      organizationId,
      name: parsed.data.name,
      putIntoUseDate: new Date(parsed.data.putIntoUseDate),
      originalCost: BigInt(Math.round(parsed.data.originalCost)),
      annualDepreciationRatePercent: parsed.data.annualDepreciationRatePercent,
    },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-tscd`);
  return undefined;
}
