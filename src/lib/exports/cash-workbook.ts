import "server-only";
import ExcelJS from "exceljs";
import {
  writeHeaderBlock,
  writeTitleBlock,
  writeSignatureBlock,
  getSignerNames,
} from "@/lib/exports/excel-common";
import { prisma } from "@/lib/db";
import { CashAccount, CashVoucherType } from "@/generated/prisma/enums";

const LAST_COL = "F";

const ACCOUNT_LABELS: Record<CashAccount, string> = {
  [CashAccount.CASH]: "Tiền mặt",
  [CashAccount.BANK]: "Tiền gửi không kỳ hạn",
};

function headerRow(sheet: ExcelJS.Worksheet, row: number, headers: string[]) {
  headers.forEach((h, i) => {
    const cell = sheet.getCell(row, i + 1);
    cell.value = h;
    cell.font = { bold: true };
    cell.alignment = { horizontal: "center", wrapText: true };
  });
}

/** Sổ chi tiết tiền — S2d-DNSN (Điều 6/8). */
export async function buildCashWorkbook(
  organizationId: string,
  fiscalYearId: string,
): Promise<ExcelJS.Buffer> {
  const [fiscalYear, organization, signers, vouchers, openingBalances] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    prisma.cashVoucher.findMany({
      where: { fiscalYearId },
      orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    }),
    prisma.cashOpeningBalance.findMany({ where: { fiscalYearId } }),
  ]);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("S2d-DNSN");
  sheet.columns = [
    { width: 14 },
    { width: 12 },
    { width: 10 },
    { width: 20 },
    { width: 28 },
    { width: 16 },
  ];

  writeHeaderBlock(sheet, {
    organizationName: organization.name,
    organizationAddress: organization.address,
    formCode: "S2d-DNSN",
    lastCol: LAST_COL,
  });

  let row = writeTitleBlock(
    sheet,
    5,
    "SỔ CHI TIẾT TIỀN",
    `Năm ${fiscalYear.label}`,
    LAST_COL,
  );

  for (const account of Object.values(CashAccount)) {
    const opening = Number(openingBalances.find((b) => b.account === account)?.amount ?? 0n);
    const accountVouchers = vouchers.filter((v) => v.account === account);
    const totalIn = accountVouchers
      .filter((v) => v.type === CashVoucherType.RECEIPT)
      .reduce((s, v) => s + Number(v.amount), 0);
    const totalOut = accountVouchers
      .filter((v) => v.type === CashVoucherType.PAYMENT)
      .reduce((s, v) => s + Number(v.amount), 0);
    sheet.getCell(`A${row}`).value = ACCOUNT_LABELS[account];
    sheet.getCell(`A${row}`).font = { bold: true };
    sheet.getCell(`C${row}`).value = "Đầu kỳ:";
    sheet.getCell(`D${row}`).value = opening;
    sheet.getCell(`D${row}`).numFmt = "#,##0";
    sheet.getCell(`E${row}`).value = "Thu/Nhận vào:";
    sheet.getCell(`F${row}`).value = totalIn;
    sheet.getCell(`F${row}`).numFmt = "#,##0";
    row += 1;
    sheet.getCell(`C${row}`).value = "Chi/Rút ra:";
    sheet.getCell(`D${row}`).value = totalOut;
    sheet.getCell(`D${row}`).numFmt = "#,##0";
    sheet.getCell(`E${row}`).value = "Tồn:";
    sheet.getCell(`E${row}`).font = { bold: true };
    sheet.getCell(`F${row}`).value = opening + totalIn - totalOut;
    sheet.getCell(`F${row}`).numFmt = "#,##0";
    sheet.getCell(`F${row}`).font = { bold: true };
    row += 1;
  }
  row += 1;

  headerRow(sheet, row, ["Số phiếu", "Ngày", "Loại", "Tài khoản", "Diễn giải", "Số tiền"]);
  row += 1;
  for (const v of vouchers) {
    sheet.getCell(`A${row}`).value = v.voucherNumber;
    sheet.getCell(`B${row}`).value = v.date.toLocaleDateString("vi-VN");
    sheet.getCell(`C${row}`).value = v.type === CashVoucherType.RECEIPT ? "Thu" : "Chi";
    sheet.getCell(`D${row}`).value = ACCOUNT_LABELS[v.account];
    sheet.getCell(`E${row}`).value = `${v.reason} — ${v.counterparty}`;
    sheet.getCell(`F${row}`).value = Number(v.amount);
    sheet.getCell(`F${row}`).numFmt = "#,##0";
    row += 1;
  }

  row += 2;
  writeSignatureBlock(sheet, row, signers);

  return workbook.xlsx.writeBuffer();
}
