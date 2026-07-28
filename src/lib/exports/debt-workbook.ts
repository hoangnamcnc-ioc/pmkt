import "server-only";
import ExcelJS from "exceljs";
import {
  writeHeaderBlock,
  writeTitleBlock,
  writeSignatureBlock,
  getSignerNames,
} from "@/lib/exports/excel-common";
import { getDebtLedger } from "@/lib/debt";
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

/** Sổ chi tiết thanh toán công nợ — S4a-DNSN, cho 1 đối tượng công nợ. */
export async function buildDebtWorkbook(
  organizationId: string,
  fiscalYearId: string,
  partnerId: string,
): Promise<ExcelJS.Buffer> {
  const [fiscalYear, organization, signers, partner, ledger] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    prisma.debtPartner.findUniqueOrThrow({ where: { id: partnerId } }),
    getDebtLedger(fiscalYearId, partnerId),
  ]);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("S4a-DNSN");
  sheet.columns = [
    { width: 14 },
    { width: 12 },
    { width: 26 },
    { width: 14 },
    { width: 12 },
    { width: 12 },
    { width: 14 },
    { width: 12 },
    { width: 12 },
  ];

  writeHeaderBlock(sheet, {
    organizationName: organization.name,
    organizationAddress: organization.address,
    formCode: "S4a-DNSN",
    lastCol: LAST_COL,
  });

  let row = writeTitleBlock(
    sheet,
    5,
    "SỔ CHI TIẾT THANH TOÁN CÔNG NỢ",
    `${partner.name} — Năm ${fiscalYear.label}`,
    LAST_COL,
  );

  headerRow(sheet, row, [
    "Số hiệu",
    "Ngày",
    "Diễn giải",
    "PS phải thu",
    "Đã thu",
    "Còn thu",
    "PS phải trả",
    "Đã trả",
    "Còn trả",
  ]);
  row += 1;

  for (const r of ledger.rows) {
    sheet.getCell(`A${row}`).value = r.docNumber;
    sheet.getCell(`B${row}`).value = r.docDate.toLocaleDateString("vi-VN");
    sheet.getCell(`C${row}`).value = r.description;
    if (r.receivableIncrease) sheet.getCell(`D${row}`).value = r.receivableIncrease;
    if (r.receivableCollected) sheet.getCell(`E${row}`).value = r.receivableCollected;
    sheet.getCell(`F${row}`).value = r.receivableBalance;
    if (r.payableIncrease) sheet.getCell(`G${row}`).value = r.payableIncrease;
    if (r.payablePaid) sheet.getCell(`H${row}`).value = r.payablePaid;
    sheet.getCell(`I${row}`).value = r.payableBalance;
    ["D", "E", "F", "G", "H", "I"].forEach((col) => {
      const cell = sheet.getCell(`${col}${row}`);
      if (typeof cell.value === "number") cell.numFmt = "#,##0";
    });
    row += 1;
  }

  sheet.getCell(`A${row}`).value = "Số dư cuối kỳ";
  sheet.getCell(`A${row}`).font = { bold: true };
  sheet.getCell(`F${row}`).value = ledger.receivableBalance;
  sheet.getCell(`F${row}`).numFmt = "#,##0";
  sheet.getCell(`F${row}`).font = { bold: true };
  sheet.getCell(`I${row}`).value = ledger.payableBalance;
  sheet.getCell(`I${row}`).numFmt = "#,##0";
  sheet.getCell(`I${row}`).font = { bold: true };
  row += 2;

  writeSignatureBlock(sheet, row, signers);

  return workbook.xlsx.writeBuffer();
}
