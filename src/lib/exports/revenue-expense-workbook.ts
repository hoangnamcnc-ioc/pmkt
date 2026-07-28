import "server-only";
import ExcelJS from "exceljs";
import {
  writeHeaderBlock,
  writeTitleBlock,
  writeSignatureBlock,
  getSignerNames,
} from "@/lib/exports/excel-common";
import { getRevenueExpenseLedger, EXPENSE_CATEGORY_LABELS } from "@/lib/revenue-expense";
import { prisma } from "@/lib/db";

const LAST_COL = "D";

function headerRow(sheet: ExcelJS.Worksheet, row: number, headers: string[]) {
  headers.forEach((h, i) => {
    const cell = sheet.getCell(row, i + 1);
    cell.value = h;
    cell.font = { bold: true };
    cell.alignment = { horizontal: "center", wrapText: true };
  });
}

function dataRow(sheet: ExcelJS.Worksheet, row: number, values: (string | number)[]) {
  values.forEach((v, i) => {
    const cell = sheet.getCell(row, i + 1);
    cell.value = v;
    if (typeof v === "number") cell.numFmt = "#,##0";
  });
}

/** Sổ chi tiết doanh thu, chi phí — S2b-DNSN (Điều 6/8). */
export async function buildRevenueExpenseWorkbook(
  organizationId: string,
  fiscalYearId: string,
): Promise<ExcelJS.Buffer> {
  const [fiscalYear, organization, signers, ledger] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    getRevenueExpenseLedger(fiscalYearId),
  ]);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("S2b-DNSN");
  sheet.columns = [{ width: 40 }, { width: 14 }, { width: 18 }, { width: 18 }];

  writeHeaderBlock(sheet, {
    organizationName: organization.name,
    organizationAddress: organization.address,
    formCode: "S2b-DNSN",
    lastCol: LAST_COL,
  });

  let row = writeTitleBlock(
    sheet,
    5,
    "SỔ CHI TIẾT DOANH THU, CHI PHÍ",
    `Năm ${fiscalYear.label}`,
    LAST_COL,
  );

  headerRow(sheet, row, ["Chỉ tiêu thuế TNDN", "", "", "Số tiền"]);
  row += 1;
  dataRow(sheet, row, ["Còn phải nộp đầu kỳ", "", "", ledger.opening]);
  row += 1;
  dataRow(sheet, row, ["Phát sinh trong kỳ", "", "", ledger.accrued]);
  row += 1;
  dataRow(sheet, row, ["Đã nộp trong kỳ", "", "", ledger.paid]);
  row += 1;
  dataRow(sheet, row, ["Còn phải nộp cuối kỳ", "", "", ledger.closing]);
  row += 2;

  sheet.getCell(`A${row}`).value = "1. Doanh thu và thu nhập";
  sheet.getCell(`A${row}`).font = { bold: true };
  row += 1;
  headerRow(sheet, row, ["Số hiệu", "Ngày", "Diễn giải", "Số tiền"]);
  row += 1;
  for (const entry of ledger.revenueEntries) {
    dataRow(sheet, row, [
      entry.docNumber,
      entry.docDate.toLocaleDateString("vi-VN"),
      entry.description,
      entry.amount,
    ]);
    row += 1;
  }
  sheet.getCell(`A${row}`).value = "Tổng cộng";
  sheet.getCell(`D${row}`).value = ledger.totalRevenue;
  sheet.getCell(`D${row}`).numFmt = "#,##0";
  row += 2;

  sheet.getCell(`A${row}`).value = "2. Chi phí";
  sheet.getCell(`A${row}`).font = { bold: true };
  row += 1;
  for (const group of ledger.expenseGroups) {
    sheet.getCell(`A${row}`).value = EXPENSE_CATEGORY_LABELS[group.category];
    row += 1;
    headerRow(sheet, row, ["Số hiệu", "Ngày", "Diễn giải", "Số tiền"]);
    row += 1;
    for (const entry of group.entries) {
      dataRow(sheet, row, [
        entry.docNumber,
        entry.docDate.toLocaleDateString("vi-VN"),
        entry.description,
        entry.amount,
      ]);
      row += 1;
    }
    sheet.getCell(`A${row}`).value = "Cộng";
    sheet.getCell(`D${row}`).value = group.totalAmount;
    sheet.getCell(`D${row}`).numFmt = "#,##0";
    row += 2;
  }

  sheet.getCell(`A${row}`).value = "Tổng chi phí";
  sheet.getCell(`A${row}`).font = { bold: true };
  sheet.getCell(`D${row}`).value = ledger.totalExpense;
  sheet.getCell(`D${row}`).numFmt = "#,##0";
  sheet.getCell(`D${row}`).font = { bold: true };
  row += 2;

  dataRow(sheet, row, ["Thu nhập tính thuế", "", "", ledger.taxableIncome]);
  row += 1;
  sheet.getCell(`A${row}`).value = `Thuế suất TNDN: ${ledger.citRatePercent}%`;
  row += 2;

  writeSignatureBlock(sheet, row, signers);

  return workbook.xlsx.writeBuffer();
}
