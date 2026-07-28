import "server-only";
import ExcelJS from "exceljs";
import {
  writeHeaderBlock,
  writeTitleBlock,
  writeSignatureBlock,
  getSignerNames,
} from "@/lib/exports/excel-common";
import { getVatNetPosition } from "@/lib/vat-net-position";
import { prisma } from "@/lib/db";
import { VatDirection } from "@/generated/prisma/enums";

const LAST_COL = "E";

function headerRow(sheet: ExcelJS.Worksheet, row: number, headers: string[]) {
  headers.forEach((h, i) => {
    const cell = sheet.getCell(row, i + 1);
    cell.value = h;
    cell.font = { bold: true };
    cell.alignment = { horizontal: "center", wrapText: true };
  });
}

function statRow(sheet: ExcelJS.Worksheet, row: number, label: string, value: string | number) {
  sheet.getCell(`A${row}`).value = label;
  sheet.getCell(`D${row}`).value = value;
  if (typeof value === "number") sheet.getCell(`D${row}`).numFmt = "#,##0";
}

/** Sổ theo dõi nghĩa vụ thuế GTGT — S3b-DNSN (Điều 7/8). */
export async function buildVatWorkbook(
  organizationId: string,
  fiscalYearId: string,
): Promise<ExcelJS.Buffer> {
  const [fiscalYear, organization, signers, position] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    getVatNetPosition(fiscalYearId),
  ]);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("S3b-DNSN");
  sheet.columns = [{ width: 34 }, { width: 12 }, { width: 10 }, { width: 30 }, { width: 16 }];

  writeHeaderBlock(sheet, {
    organizationName: organization.name,
    organizationAddress: organization.address,
    formCode: "S3b-DNSN",
    lastCol: LAST_COL,
  });

  let row = writeTitleBlock(
    sheet,
    5,
    "SỔ THEO DÕI NGHĨA VỤ THUẾ GTGT",
    `Năm ${fiscalYear.label}`,
    LAST_COL,
  );

  const signedLabel = (v: number) =>
    v > 0 ? `${v.toLocaleString("vi-VN")} (còn phải nộp)` : `${Math.abs(v).toLocaleString("vi-VN")} (còn được khấu trừ/hoàn)`;

  statRow(sheet, row, "Số dư đầu kỳ", position.opening === 0 ? 0 : signedLabel(position.opening));
  row += 1;
  statRow(sheet, row, "Thuế GTGT đầu vào được khấu trừ", position.totalInput);
  row += 1;
  statRow(sheet, row, "Thuế GTGT đầu ra", position.totalOutput);
  row += 1;
  statRow(sheet, row, "Đã nộp trong kỳ", position.paid);
  row += 1;
  statRow(sheet, row, "Đã được hoàn trong kỳ", position.refunded);
  row += 1;
  statRow(sheet, row, "Số dư cuối kỳ", position.closing === 0 ? 0 : signedLabel(position.closing));
  row += 2;

  headerRow(sheet, row, ["Số hiệu", "Ngày", "Chiều", "Diễn giải", "Số thuế GTGT"]);
  row += 1;
  for (const t of position.transactions) {
    sheet.getCell(`A${row}`).value = t.docNumber;
    sheet.getCell(`B${row}`).value = t.docDate.toLocaleDateString("vi-VN");
    sheet.getCell(`C${row}`).value = t.direction === VatDirection.OUTPUT ? "Đầu ra" : "Đầu vào";
    sheet.getCell(`D${row}`).value = t.description;
    sheet.getCell(`E${row}`).value = t.vatAmount;
    sheet.getCell(`E${row}`).numFmt = "#,##0";
    row += 1;
  }

  row += 2;
  writeSignatureBlock(sheet, row, signers);

  return workbook.xlsx.writeBuffer();
}
