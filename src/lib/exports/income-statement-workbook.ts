import "server-only";
import ExcelJS from "exceljs";
import {
  writeHeaderBlock,
  writeTitleBlock,
  writeSignatureBlock,
  setStandardColumnWidths,
  getSignerNames,
} from "@/lib/exports/excel-common";
import { getIncomeStatement } from "@/lib/financial-statements";
import { prisma } from "@/lib/db";

function addRow(
  sheet: ExcelJS.Worksheet,
  row: number,
  label: string,
  code: string,
  current: number,
  prior: number | undefined,
  bold = false,
) {
  sheet.getCell(`A${row}`).value = label;
  sheet.getCell(`B${row}`).value = code;
  sheet.getCell(`B${row}`).alignment = { horizontal: "center" };
  sheet.getCell(`C${row}`).value = current;
  sheet.getCell(`C${row}`).numFmt = "#,##0";
  sheet.getCell(`D${row}`).value = prior ?? 0;
  sheet.getCell(`D${row}`).numFmt = "#,##0";
  if (bold) {
    ["A", "B", "C", "D"].forEach((col) => {
      sheet.getCell(`${col}${row}`).font = { bold: true };
    });
  }
}

export async function buildIncomeStatementWorkbook(
  organizationId: string,
  fiscalYearId: string,
): Promise<ExcelJS.Buffer> {
  const [fiscalYear, income, signers, organization] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    getIncomeStatement(fiscalYearId),
    getSignerNames(organizationId),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
  ]);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("B02-DNSN");
  setStandardColumnWidths(sheet);

  writeHeaderBlock(sheet, {
    organizationName: organization.name,
    organizationAddress: organization.address,
    formCode: "B02-DNSN",
  });

  let row = writeTitleBlock(
    sheet,
    5,
    "BÁO CÁO KẾT QUẢ HOẠT ĐỘNG KINH DOANH",
    `Năm ${fiscalYear.label}`,
  );

  sheet.getCell(`A${row}`).value = "Chỉ tiêu";
  sheet.getCell(`B${row}`).value = "Mã số";
  sheet.getCell(`C${row}`).value = "Năm nay";
  sheet.getCell(`D${row}`).value = income.priorPeriodLabel
    ? `Năm trước (${income.priorPeriodLabel})`
    : "Năm trước";
  ["A", "B", "C", "D"].forEach((col) => {
    sheet.getCell(`${col}${row}`).font = { bold: true };
    sheet.getCell(`${col}${row}`).alignment = { horizontal: "center", wrapText: true };
  });
  row += 1;

  addRow(
    sheet,
    row++,
    "Doanh thu và thu nhập thuần",
    "01",
    income.current.revenue,
    income.prior?.revenue,
  );
  addRow(sheet, row++, "Các khoản chi phí", "02", income.current.expenses, income.prior?.expenses);
  addRow(
    sheet,
    row++,
    "Lợi nhuận kế toán trước thuế TNDN",
    "03",
    income.current.profitBeforeTax,
    income.prior?.profitBeforeTax,
    true,
  );
  addRow(
    sheet,
    row++,
    "Chi phí thuế TNDN",
    "10",
    income.current.citExpense,
    income.prior?.citExpense,
  );
  addRow(
    sheet,
    row++,
    "Lợi nhuận sau thuế TNDN",
    "20",
    income.current.profitAfterTax,
    income.prior?.profitAfterTax,
    true,
  );

  row += 2;
  writeSignatureBlock(sheet, row, signers);

  return workbook.xlsx.writeBuffer();
}
