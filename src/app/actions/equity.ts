"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireFiscalYearOwnership } from "@/lib/fiscal-year";
import { EquityAccountType } from "@/generated/prisma/enums";

export type ActionFormState = { error: string } | undefined;

const openingBalanceSchema = z.object({
  accountType: z.enum(EquityAccountType),
  amount: z.coerce.number().nonnegative("Số tiền không hợp lệ"),
});

export async function setEquityOpeningBalanceAction(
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
    accountType: formData.get("accountType"),
    amount: formData.get("amount"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  await prisma.equityOpeningBalance.upsert({
    where: {
      fiscalYearId_accountType: { fiscalYearId, accountType: parsed.data.accountType },
    },
    create: {
      fiscalYearId,
      accountType: parsed.data.accountType,
      amount: BigInt(Math.round(parsed.data.amount)),
    },
    update: { amount: BigInt(Math.round(parsed.data.amount)) },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-von-chu-so-huu`);
  return undefined;
}

const createEntrySchema = z.object({
  accountType: z.enum(EquityAccountType),
  kind: z.enum(["INCREASE", "DECREASE"]),
  docNumber: z.string().trim().optional(),
  docDate: z.iso.date("Ngày không hợp lệ"),
  description: z.string().trim().min(1, "Vui lòng nhập diễn giải"),
  amount: z.coerce.number().positive("Số tiền phải lớn hơn 0"),
});

export async function createEquityEntryAction(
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
    accountType: formData.get("accountType"),
    kind: formData.get("kind"),
    docNumber: formData.get("docNumber") || undefined,
    docDate: formData.get("docDate"),
    description: formData.get("description"),
    amount: formData.get("amount"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const amount = BigInt(Math.round(parsed.data.amount));

  await prisma.equityEntry.create({
    data: {
      fiscalYearId,
      accountType: parsed.data.accountType,
      docNumber: parsed.data.docNumber,
      docDate: new Date(parsed.data.docDate),
      description: parsed.data.description,
      increase: parsed.data.kind === "INCREASE" ? amount : BigInt(0),
      decrease: parsed.data.kind === "DECREASE" ? amount : BigInt(0),
    },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-von-chu-so-huu`);
  return undefined;
}
