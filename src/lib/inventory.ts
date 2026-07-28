import "server-only";
import { prisma } from "@/lib/db";

export type InventoryLedgerRow = {
  voucherId: string;
  date: Date;
  voucherNumber: string;
  type: "IN" | "OUT";
  note: string | null;
  quantityIn: number;
  valueIn: number;
  quantityOut: number;
  valueOut: number;
  unitCost: number;
  balanceQuantity: number;
  balanceValue: number;
};

export type InventoryLedger = {
  openingQuantity: number;
  openingValue: number;
  rows: InventoryLedgerRow[];
  closingQuantity: number;
  closingValue: number;
};

/**
 * Tính sổ chi tiết vật liệu, dụng cụ, sản phẩm, hàng hóa (S2c-DNSN) cho một vật tư
 * trong một năm tài chính: số dư đầu kỳ + toàn bộ phiếu nhập/xuất, tính tuần tự theo
 * ngày, đơn giá xuất kho tính bình quân gia quyền tại mỗi thời điểm xuất theo đúng
 * công thức của Thông tư:
 *   Đơn giá xuất kho = (Giá trị tồn đầu kỳ + Giá trị nhập trong kỳ tính đến thời điểm đó)
 *                     / (Số lượng tồn đầu kỳ + Số lượng nhập trong kỳ tính đến thời điểm đó)
 */
export async function getInventoryLedger(
  inventoryItemId: string,
  fiscalYearId: string,
): Promise<InventoryLedger> {
  const [opening, vouchers] = await Promise.all([
    prisma.inventoryOpeningBalance.findUnique({
      where: { fiscalYearId_inventoryItemId: { fiscalYearId, inventoryItemId } },
    }),
    prisma.inventoryVoucher.findMany({
      where: { fiscalYearId, inventoryItemId },
      orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    }),
  ]);

  const openingQuantity = opening?.quantity ?? 0;
  const openingValue = openingQuantity * (opening?.unitCost ?? 0);

  let quantity = openingQuantity;
  let value = openingValue;
  const rows: InventoryLedgerRow[] = [];

  for (const voucher of vouchers) {
    const totalAmount = Number(voucher.totalAmount);

    if (voucher.type === "IN") {
      quantity += voucher.quantity;
      value += totalAmount;
      rows.push({
        voucherId: voucher.id,
        date: voucher.date,
        voucherNumber: voucher.voucherNumber,
        type: "IN",
        note: voucher.note,
        quantityIn: voucher.quantity,
        valueIn: totalAmount,
        quantityOut: 0,
        valueOut: 0,
        unitCost: voucher.unitCost,
        balanceQuantity: quantity,
        balanceValue: value,
      });
    } else {
      quantity -= voucher.quantity;
      value -= totalAmount;
      rows.push({
        voucherId: voucher.id,
        date: voucher.date,
        voucherNumber: voucher.voucherNumber,
        type: "OUT",
        note: voucher.note,
        quantityIn: 0,
        valueIn: 0,
        quantityOut: voucher.quantity,
        valueOut: totalAmount,
        unitCost: voucher.unitCost,
        balanceQuantity: quantity,
        balanceValue: value,
      });
    }
  }

  return {
    openingQuantity,
    openingValue,
    rows,
    closingQuantity: quantity,
    closingValue: value,
  };
}

/**
 * Đơn giá bình quân gia quyền tại thời điểm hiện tại (dựa trên số dư đầu kỳ + các
 * phiếu nhập/xuất đã có), dùng để tính đơn giá cho một phiếu xuất kho mới.
 */
export async function getCurrentWeightedAverageCost(
  inventoryItemId: string,
  fiscalYearId: string,
): Promise<{ quantity: number; unitCost: number }> {
  const ledger = await getInventoryLedger(inventoryItemId, fiscalYearId);
  const quantity = ledger.closingQuantity;
  const unitCost = quantity > 0 ? ledger.closingValue / quantity : 0;
  return { quantity, unitCost };
}
