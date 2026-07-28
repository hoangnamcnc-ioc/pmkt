import "server-only";
import ExcelJS from "exceljs";
import {
  writeHeaderBlock,
  writeTitleBlock,
  writeSignatureBlock,
  getSignerNames,
} from "@/lib/exports/excel-common";
import { amountToVietnameseWords } from "@/lib/vietnamese-number-words";
import { prisma } from "@/lib/db";
import { InventoryVoucherType } from "@/generated/prisma/enums";

const LAST_COL = "E";

const FORM_CODE: Record<InventoryVoucherType, string> = {
  [InventoryVoucherType.IN]: "01-VT",
  [InventoryVoucherType.OUT]: "02-VT",
};

const TITLE: Record<InventoryVoucherType, string> = {
  [InventoryVoucherType.IN]: "PHIẾU NHẬP KHO",
  [InventoryVoucherType.OUT]: "PHIẾU XUẤT KHO",
};

function fieldRow(sheet: ExcelJS.Worksheet, row: number, label: string, value: string) {
  sheet.getCell(`A${row}`).value = label;
  sheet.getCell(`A${row}`).font = { bold: true };
  sheet.mergeCells(`B${row}:${LAST_COL}${row}`);
  sheet.getCell(`B${row}`).value = value;
}

/** Phiếu nhập kho (01-VT) / Phiếu xuất kho (02-VT) — in đơn lẻ 1 chứng từ. */
export async function buildInventoryVoucherWorkbook(
  organizationId: string,
  fiscalYearId: string,
  voucherId: string,
): Promise<ExcelJS.Buffer> {
  const [organization, signers, voucher] = await Promise.all([
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    prisma.inventoryVoucher.findUniqueOrThrow({
      where: { id: voucherId },
      include: { inventoryItem: true },
    }),
  ]);

  const formCode = FORM_CODE[voucher.type];

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(formCode);
  sheet.columns = [{ width: 24 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 18 }];

  writeHeaderBlock(sheet, {
    organizationName: organization.name,
    organizationAddress: organization.address,
    formCode,
    lastCol: LAST_COL,
  });

  let row = writeTitleBlock(
    sheet,
    5,
    TITLE[voucher.type],
    `Số: ${voucher.voucherNumber} — Ngày ${voucher.date.toLocaleDateString("vi-VN")}`,
    LAST_COL,
  );

  fieldRow(sheet, row++, "Tên vật tư, hàng hóa", voucher.inventoryItem.name);
  fieldRow(sheet, row++, "Đơn vị tính", voucher.inventoryItem.unit);

  sheet.getCell(`A${row}`).value = "Số lượng";
  sheet.getCell(`A${row}`).font = { bold: true };
  sheet.getCell(`B${row}`).value = voucher.quantity;
  row += 1;

  sheet.getCell(`A${row}`).value = "Đơn giá";
  sheet.getCell(`A${row}`).font = { bold: true };
  sheet.getCell(`B${row}`).value = voucher.unitCost;
  sheet.getCell(`B${row}`).numFmt = "#,##0.##";
  row += 1;

  sheet.getCell(`A${row}`).value = "Thành tiền";
  sheet.getCell(`A${row}`).font = { bold: true };
  sheet.getCell(`B${row}`).value = Number(voucher.totalAmount);
  sheet.getCell(`B${row}`).numFmt = "#,##0";
  row += 1;

  fieldRow(sheet, row++, "Bằng chữ", amountToVietnameseWords(voucher.totalAmount));
  if (voucher.note) {
    fieldRow(sheet, row++, "Ghi chú", voucher.note);
  }

  row += 2;
  writeSignatureBlock(sheet, row, signers);

  return workbook.xlsx.writeBuffer();
}
