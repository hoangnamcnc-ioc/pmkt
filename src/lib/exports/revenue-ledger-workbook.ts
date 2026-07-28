import "server-only";
import ExcelJS from "exceljs";
import {
  writeHeaderBlock,
  writeTitleBlock,
  writeSignatureBlock,
  getSignerNames,
} from "@/lib/exports/excel-common";
import { prisma } from "@/lib/db";
import { resolveAccountingCase } from "@/lib/accounting-case";
import { getObligationLedger } from "@/lib/tax-obligation";
import { TaxType } from "@/generated/prisma/enums";

const LAST_COL = "E";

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

/** Sổ doanh thu bán hàng hóa, dịch vụ — S1/S2a/S3a-DNSN tuỳ case (Điều 5/6/7). */
export async function buildRevenueLedgerWorkbook(
  organizationId: string,
  fiscalYearId: string,
): Promise<ExcelJS.Buffer> {
  const [fiscalYear, organization, signers] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
  ]);
  const caseConfig = resolveAccountingCase(fiscalYear.vatMethod, fiscalYear.citMethod);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(caseConfig.revenueLedgerForm);
  sheet.columns = [{ width: 34 }, { width: 12 }, { width: 16 }, { width: 16 }, { width: 4 }];

  writeHeaderBlock(sheet, {
    organizationName: organization.name,
    organizationAddress: organization.address,
    formCode: caseConfig.revenueLedgerForm,
    lastCol: LAST_COL,
  });

  let row = writeTitleBlock(
    sheet,
    5,
    "SỔ DOANH THU BÁN HÀNG HÓA, DỊCH VỤ",
    `Năm ${fiscalYear.label}`,
    LAST_COL,
  );

  if (caseConfig.article === 5) {
    const categories = await prisma.revenueCategory.findMany({
      where: { fiscalYearId },
      orderBy: { sortOrder: "asc" },
      include: { entries: { orderBy: { docDate: "asc" } } },
    });

    let totalVat = 0n;
    let totalCit = 0n;

    for (const category of categories) {
      sheet.getCell(`A${row}`).value =
        `${category.name} (% GTGT: ${category.vatRatePercent ?? 0}, % TNDN: ${category.citRatePercent ?? 0})`;
      sheet.getCell(`A${row}`).font = { bold: true };
      row += 1;
      headerRow(sheet, row, ["Số hiệu", "Ngày", "Diễn giải", "Số tiền"]);
      row += 1;

      let groupAmount = 0n;
      let groupVat = 0n;
      let groupCit = 0n;
      for (const entry of category.entries) {
        dataRow(sheet, row, [
          entry.docNumber,
          entry.docDate.toLocaleDateString("vi-VN"),
          entry.description,
          Number(entry.amount),
        ]);
        row += 1;
        groupAmount += entry.amount;
        groupVat += entry.vatAmount;
        groupCit += entry.citAmount;
      }
      totalVat += groupVat;
      totalCit += groupCit;

      sheet.getCell(`A${row}`).value = "Tổng cộng";
      sheet.getCell(`D${row}`).value = Number(groupAmount);
      sheet.getCell(`D${row}`).numFmt = "#,##0";
      row += 1;
      sheet.getCell(`A${row}`).value = "Thuế GTGT";
      sheet.getCell(`D${row}`).value = Number(groupVat);
      sheet.getCell(`D${row}`).numFmt = "#,##0";
      row += 1;
      sheet.getCell(`A${row}`).value = "Thuế TNDN";
      sheet.getCell(`D${row}`).value = Number(groupCit);
      sheet.getCell(`D${row}`).numFmt = "#,##0";
      row += 2;
    }

    sheet.getCell(`A${row}`).value = "Tổng số thuế GTGT phải nộp";
    sheet.getCell(`A${row}`).font = { bold: true };
    sheet.getCell(`D${row}`).value = Number(totalVat);
    sheet.getCell(`D${row}`).numFmt = "#,##0";
    sheet.getCell(`D${row}`).font = { bold: true };
    row += 1;
    sheet.getCell(`A${row}`).value = "Tổng số thuế TNDN phải nộp";
    sheet.getCell(`A${row}`).font = { bold: true };
    sheet.getCell(`D${row}`).value = Number(totalCit);
    sheet.getCell(`D${row}`).numFmt = "#,##0";
    sheet.getCell(`D${row}`).font = { bold: true };
    row += 2;
  } else {
    const taxType = caseConfig.article === 6 ? TaxType.VAT : TaxType.CIT;
    const taxLabel = taxType === TaxType.VAT ? "GTGT" : "TNDN";
    const ledger = await getObligationLedger(fiscalYearId, taxType);

    headerRow(sheet, row, [`Chỉ tiêu thuế ${taxLabel}`, "", "", "Số tiền"]);
    row += 1;
    dataRow(sheet, row, [`Còn phải nộp đầu kỳ`, "", "", ledger.opening]);
    row += 1;
    dataRow(sheet, row, [`Phát sinh trong kỳ`, "", "", ledger.accrued]);
    row += 1;
    dataRow(sheet, row, [`Đã nộp trong kỳ`, "", "", ledger.paid]);
    row += 1;
    dataRow(sheet, row, [`Còn phải nộp cuối kỳ`, "", "", ledger.closing]);
    row += 2;

    for (const group of ledger.groups) {
      sheet.getCell(`A${row}`).value = `${group.categoryName} (% ${taxLabel}: ${group.ratePercent ?? 0})`;
      sheet.getCell(`A${row}`).font = { bold: true };
      row += 1;
      headerRow(sheet, row, ["Số hiệu", "Ngày", "Diễn giải", "Số tiền", `Thuế ${taxLabel}`]);
      row += 1;
      for (const entry of group.entries) {
        dataRow(sheet, row, [
          entry.docNumber,
          entry.docDate.toLocaleDateString("vi-VN"),
          entry.description,
          entry.amount,
          entry.tax,
        ]);
        row += 1;
      }
      sheet.getCell(`A${row}`).value = `Thuế ${taxLabel}`;
      sheet.getCell(`E${row}`).value = group.totalTax;
      sheet.getCell(`E${row}`).numFmt = "#,##0";
      row += 2;
    }
  }

  row += 1;
  writeSignatureBlock(sheet, row, signers);

  return workbook.xlsx.writeBuffer();
}
