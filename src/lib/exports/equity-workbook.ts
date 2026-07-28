import "server-only";
import ExcelJS from "exceljs";
import {
  writeHeaderBlock,
  writeTitleBlock,
  writeSignatureBlock,
  getSignerNames,
} from "@/lib/exports/excel-common";
import { getEquityLedger, EQUITY_ACCOUNT_LABELS } from "@/lib/equity";
import { prisma } from "@/lib/db";

const LAST_COL = "E";

function headerRow(sheet: ExcelJS.Worksheet, row: number, headers: string[]) {
  headers.forEach((h, i) => {
    const cell = sheet.getCell(row, i + 1);
    cell.value = h;
    cell.font = { bold: true };
    cell.alignment = { horizontal: "center", wrapText: true };
  });
}

/** Sổ theo dõi vốn chủ sở hữu — S4d-DNSN (Điều 9, mọi case). */
export async function buildEquityWorkbook(
  organizationId: string,
  fiscalYearId: string,
): Promise<ExcelJS.Buffer> {
  const [fiscalYear, organization, signers, accounts] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    getEquityLedger(fiscalYearId),
  ]);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("S4d-DNSN");
  sheet.columns = [{ width: 14 }, { width: 12 }, { width: 30 }, { width: 16 }, { width: 16 }];

  writeHeaderBlock(sheet, {
    organizationName: organization.name,
    organizationAddress: organization.address,
    formCode: "S4d-DNSN",
    lastCol: LAST_COL,
  });

  let row = writeTitleBlock(
    sheet,
    5,
    "SỔ THEO DÕI VỐN CHỦ SỞ HỮU",
    `Năm ${fiscalYear.label}`,
    LAST_COL,
  );

  for (const account of accounts) {
    sheet.getCell(`A${row}`).value = EQUITY_ACCOUNT_LABELS[account.accountType];
    sheet.getCell(`A${row}`).font = { bold: true };
    row += 1;
    sheet.getCell(`A${row}`).value = "Số dư đầu kỳ";
    sheet.getCell(`D${row}`).value = account.opening;
    sheet.getCell(`D${row}`).numFmt = "#,##0";
    row += 1;

    headerRow(sheet, row, ["Số hiệu", "Ngày", "Diễn giải", "Tăng", "Giảm"]);
    row += 1;
    for (const e of account.entries) {
      sheet.getCell(`A${row}`).value = e.docNumber ?? "";
      sheet.getCell(`B${row}`).value = e.docDate.toLocaleDateString("vi-VN");
      sheet.getCell(`C${row}`).value = e.description;
      if (e.increase) {
        sheet.getCell(`D${row}`).value = e.increase;
        sheet.getCell(`D${row}`).numFmt = "#,##0";
      }
      if (e.decrease) {
        sheet.getCell(`E${row}`).value = e.decrease;
        sheet.getCell(`E${row}`).numFmt = "#,##0";
      }
      row += 1;
    }

    sheet.getCell(`A${row}`).value = "Số dư cuối kỳ";
    sheet.getCell(`A${row}`).font = { bold: true };
    sheet.getCell(`D${row}`).value = account.closing;
    sheet.getCell(`D${row}`).numFmt = "#,##0";
    sheet.getCell(`D${row}`).font = { bold: true };
    row += 2;
  }

  row += 1;
  writeSignatureBlock(sheet, row, signers);

  return workbook.xlsx.writeBuffer();
}
