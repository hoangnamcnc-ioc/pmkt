"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireMembership } from "@/lib/auth";
import { requireFiscalYearOwnership } from "@/lib/fiscal-year";
import { DEBT_ENTRY_KINDS } from "@/lib/debt-constants";

export type ActionFormState = { error: string } | undefined;

const createPartnerSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên đối tượng công nợ"),
  address: z.string().trim().optional(),
});

export async function createDebtPartnerAction(
  organizationId: string,
  fiscalYearId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  await requireMembership(organizationId);

  const parsed = createPartnerSchema.safeParse({
    name: formData.get("name"),
    address: formData.get("address") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  await prisma.debtPartner.create({
    data: { organizationId, name: parsed.data.name, address: parsed.data.address },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-cong-no`);
  return undefined;
}


const createEntrySchema = z.object({
  kind: z.enum(DEBT_ENTRY_KINDS),
  docNumber: z.string().trim().min(1, "Vui lòng nhập số hiệu chứng từ"),
  docDate: z.iso.date("Ngày không hợp lệ"),
  description: z.string().trim().min(1, "Vui lòng nhập diễn giải"),
  amount: z.coerce.number().positive("Số tiền phải lớn hơn 0"),
});

export async function createDebtEntryAction(
  organizationId: string,
  fiscalYearId: string,
  partnerId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const fiscalYear = await requireFiscalYearOwnership(organizationId, fiscalYearId);
  if (!fiscalYear) {
    return { error: "Năm tài chính không hợp lệ" };
  }

  const partner = await prisma.debtPartner.findUnique({ where: { id: partnerId } });
  if (!partner || partner.organizationId !== organizationId) {
    return { error: "Đối tượng công nợ không hợp lệ" };
  }

  const parsed = createEntrySchema.safeParse({
    kind: formData.get("kind"),
    docNumber: formData.get("docNumber"),
    docDate: formData.get("docDate"),
    description: formData.get("description"),
    amount: formData.get("amount"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const amount = BigInt(Math.round(parsed.data.amount));
  const zero = BigInt(0);

  await prisma.debtEntry.create({
    data: {
      fiscalYearId,
      partnerId,
      docNumber: parsed.data.docNumber,
      docDate: new Date(parsed.data.docDate),
      description: parsed.data.description,
      receivableIncrease: parsed.data.kind === "RECEIVABLE_INCREASE" ? amount : zero,
      receivableCollected: parsed.data.kind === "RECEIVABLE_COLLECTED" ? amount : zero,
      payableIncrease: parsed.data.kind === "PAYABLE_INCREASE" ? amount : zero,
      payablePaid: parsed.data.kind === "PAYABLE_PAID" ? amount : zero,
    },
  });

  revalidatePath(
    `/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-cong-no/${partnerId}`,
  );
  return undefined;
}
