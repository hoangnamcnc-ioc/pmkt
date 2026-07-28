"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireMembership } from "@/lib/auth";
import { requireFiscalYearOwnership } from "@/lib/fiscal-year";
import { nextVoucherNumber } from "@/lib/voucher-numbering";
import { getCurrentWeightedAverageCost } from "@/lib/inventory";
import { InventoryVoucherType } from "@/generated/prisma/enums";

export type ActionFormState = { error: string } | undefined;

const createItemSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên vật tư/hàng hóa"),
  unit: z.string().trim().min(1, "Vui lòng nhập đơn vị tính"),
});

export async function createInventoryItemAction(
  organizationId: string,
  fiscalYearId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  await requireMembership(organizationId);

  const parsed = createItemSchema.safeParse({
    name: formData.get("name"),
    unit: formData.get("unit"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  await prisma.inventoryItem.create({
    data: { organizationId, name: parsed.data.name, unit: parsed.data.unit },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-vat-tu`);
  return undefined;
}

const openingBalanceSchema = z.object({
  quantity: z.coerce.number().nonnegative("Số lượng không hợp lệ"),
  unitCost: z.coerce.number().nonnegative("Đơn giá không hợp lệ"),
});

export async function setInventoryOpeningBalanceAction(
  organizationId: string,
  fiscalYearId: string,
  inventoryItemId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const fiscalYear = await requireFiscalYearOwnership(organizationId, fiscalYearId);
  if (!fiscalYear) {
    return { error: "Năm tài chính không hợp lệ" };
  }

  const item = await prisma.inventoryItem.findUnique({ where: { id: inventoryItemId } });
  if (!item || item.organizationId !== organizationId) {
    return { error: "Vật tư/hàng hóa không hợp lệ" };
  }

  const parsed = openingBalanceSchema.safeParse({
    quantity: formData.get("quantity"),
    unitCost: formData.get("unitCost"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const existingVoucherCount = await prisma.inventoryVoucher.count({
    where: { fiscalYearId, inventoryItemId },
  });
  if (existingVoucherCount > 0) {
    return {
      error: "Không thể sửa số dư đầu kỳ sau khi đã có phiếu nhập/xuất trong năm này",
    };
  }

  await prisma.inventoryOpeningBalance.upsert({
    where: { fiscalYearId_inventoryItemId: { fiscalYearId, inventoryItemId } },
    create: {
      fiscalYearId,
      inventoryItemId,
      quantity: parsed.data.quantity,
      unitCost: parsed.data.unitCost,
    },
    update: {
      quantity: parsed.data.quantity,
      unitCost: parsed.data.unitCost,
    },
  });

  revalidatePath(
    `/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-vat-tu/${inventoryItemId}`,
  );
  return undefined;
}

const VOUCHER_PREFIX: Record<InventoryVoucherType, string> = {
  [InventoryVoucherType.IN]: "PN",
  [InventoryVoucherType.OUT]: "PX",
};

const createInVoucherSchema = z.object({
  date: z.iso.date("Ngày không hợp lệ"),
  quantity: z.coerce.number().positive("Số lượng phải lớn hơn 0"),
  unitCost: z.coerce.number().nonnegative("Đơn giá không hợp lệ"),
  note: z.string().trim().optional(),
});

const createOutVoucherSchema = z.object({
  date: z.iso.date("Ngày không hợp lệ"),
  quantity: z.coerce.number().positive("Số lượng phải lớn hơn 0"),
  note: z.string().trim().optional(),
});

export async function createInventoryVoucherAction(
  organizationId: string,
  fiscalYearId: string,
  inventoryItemId: string,
  type: InventoryVoucherType,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const fiscalYear = await requireFiscalYearOwnership(organizationId, fiscalYearId);
  if (!fiscalYear) {
    return { error: "Năm tài chính không hợp lệ" };
  }

  const item = await prisma.inventoryItem.findUnique({ where: { id: inventoryItemId } });
  if (!item || item.organizationId !== organizationId) {
    return { error: "Vật tư/hàng hóa không hợp lệ" };
  }

  let quantity: number;
  let unitCost: number;
  let note: string | undefined;

  if (type === InventoryVoucherType.IN) {
    const parsed = createInVoucherSchema.safeParse({
      date: formData.get("date"),
      quantity: formData.get("quantity"),
      unitCost: formData.get("unitCost"),
      note: formData.get("note") || undefined,
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
    }
    quantity = parsed.data.quantity;
    unitCost = parsed.data.unitCost;
    note = parsed.data.note;

    const existingCount = await prisma.inventoryVoucher.count({
      where: { fiscalYearId, type },
    });
    await prisma.inventoryVoucher.create({
      data: {
        fiscalYearId,
        inventoryItemId,
        type,
        voucherNumber: nextVoucherNumber(VOUCHER_PREFIX[type], existingCount),
        date: new Date(parsed.data.date),
        quantity,
        unitCost,
        totalAmount: BigInt(Math.round(quantity * unitCost)),
        note,
      },
    });
  } else {
    const parsed = createOutVoucherSchema.safeParse({
      date: formData.get("date"),
      quantity: formData.get("quantity"),
      note: formData.get("note") || undefined,
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
    }
    quantity = parsed.data.quantity;
    note = parsed.data.note;

    const current = await getCurrentWeightedAverageCost(inventoryItemId, fiscalYearId);
    if (quantity > current.quantity) {
      return {
        error: `Số lượng tồn không đủ (hiện còn ${current.quantity})`,
      };
    }
    unitCost = current.unitCost;

    const existingCount = await prisma.inventoryVoucher.count({
      where: { fiscalYearId, type },
    });
    await prisma.inventoryVoucher.create({
      data: {
        fiscalYearId,
        inventoryItemId,
        type,
        voucherNumber: nextVoucherNumber(VOUCHER_PREFIX[type], existingCount),
        date: new Date(parsed.data.date),
        quantity,
        unitCost,
        totalAmount: BigInt(Math.round(quantity * unitCost)),
        note,
      },
    });
  }

  revalidatePath(
    `/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-vat-tu/${inventoryItemId}`,
  );
  return undefined;
}
