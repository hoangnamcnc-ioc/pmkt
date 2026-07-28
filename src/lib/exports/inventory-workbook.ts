import "server-only";
import ExcelJS from "exceljs";
import {
  writeHeaderBlock,
  writeTitleBlock,
  writeSignatureBlock,
  getSignerNames,
} from "@/lib/exports/excel-common";
import { getInventoryLedger } from "@/lib/inventory";
import { prisma } from "@/lib/db";

const LAST_COL = "I";

function headerRow(sheet: ExcelJS.Worksheet, row: number, headers: string[]) {
  headers.forEach((h, i) => {
    const cell = sheet.getCell(row, i + 1);
    cell.value = h;
    cell.font = { bold: true };
    cell.alignment = { horizontal: "center", wrapText: true };
  });
}

/** Sổ chi tiết vật liệu, dụng cụ, sản phẩm, hàng hóa — S2c-DNSN, cho 1 vật tư. */
export async function buildInventoryWorkbook(
  organizationId: string,
  fiscalYearId: string,
  inventoryItemId: string,
): Promise<ExcelJS.Buffer> {
  const [fiscalYear, organization, signers, item, ledger] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    prisma.inventoryItem.findUniqueOrThrow({ where: { id: inventoryItemId } }),
    getInventoryLedger(inventoryItemId, fiscalYearId),
  ]);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("S2c-DNSN");
  sheet.columns = [
    { width: 14 },
    { width: 12 },
    { width: 10 },
    { width: 14 },
    { width: 10 },
    { width: 16 },
    { width: 10 },
    { width: 16 },
    { width: 10 },
  ];

  writeHeaderBlock(sheet, {
    organizationName: organization.name,
    organizationAddress: organization.address,
    formCode: "S2c-DNSN",
    lastCol: LAST_COL,
  });

  let row = writeTitleBlock(
    sheet,
    5,
    "SỔ CHI TIẾT VẬT LIỆU, DỤNG CỤ, SẢN PHẨM, HÀNG HÓA",
    `${item.name} — Đơn vị tính: ${item.unit} — Năm ${fiscalYear.label}`,
    LAST_COL,
  );

  headerRow(sheet, row, [
    "Số phiếu",
    "Ngày",
    "Loại",
    "Đơn giá",
    "SL nhập",
    "Giá trị nhập",
    "SL xuất",
    "Giá trị xuất",
    "Tồn",
  ]);
  row += 1;

  sheet.getCell(`C${row}`).value = "Số dư đầu kỳ";
  sheet.getCell(`C${row}`).font = { bold: true };
  sheet.getCell(`I${row}`).value = ledger.openingQuantity;
  row += 1;

  for (const r of ledger.rows) {
    sheet.getCell(`A${row}`).value = r.voucherNumber;
    sheet.getCell(`B${row}`).value = r.date.toLocaleDateString("vi-VN");
    sheet.getCell(`C${row}`).value = r.type === "IN" ? "Nhập" : "Xuất";
    sheet.getCell(`D${row}`).value = r.unitCost;
    sheet.getCell(`D${row}`).numFmt = "#,##0.##";
    if (r.quantityIn) sheet.getCell(`E${row}`).value = r.quantityIn;
    if (r.valueIn) {
      sheet.getCell(`F${row}`).value = r.valueIn;
      sheet.getCell(`F${row}`).numFmt = "#,##0";
    }
    if (r.quantityOut) sheet.getCell(`G${row}`).value = r.quantityOut;
    if (r.valueOut) {
      sheet.getCell(`H${row}`).value = r.valueOut;
      sheet.getCell(`H${row}`).numFmt = "#,##0";
    }
    sheet.getCell(`I${row}`).value = r.balanceQuantity;
    row += 1;
  }

  sheet.getCell(`C${row}`).value = "Số dư cuối kỳ";
  sheet.getCell(`C${row}`).font = { bold: true };
  sheet.getCell(`I${row}`).value = ledger.closingQuantity;
  sheet.getCell(`I${row}`).font = { bold: true };
  row += 1;

  sheet.getCell(`A${row}`).value = `Giá trị tồn cuối kỳ: ${ledger.closingValue.toLocaleString("vi-VN")} đ`;
  row += 2;

  writeSignatureBlock(sheet, row, signers);

  return workbook.xlsx.writeBuffer();
}
