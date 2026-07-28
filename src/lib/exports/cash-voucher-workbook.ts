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
import { CashAccount, CashVoucherType } from "@/generated/prisma/enums";

const LAST_COL = "E";

const ACCOUNT_LABELS: Record<CashAccount, string> = {
  [CashAccount.CASH]: "Tiền mặt",
  [CashAccount.BANK]: "Tiền gửi không kỳ hạn",
};

const FORM_CODE: Record<CashVoucherType, string> = {
  [CashVoucherType.RECEIPT]: "01-TT",
  [CashVoucherType.PAYMENT]: "02-TT",
};

const TITLE: Record<CashVoucherType, string> = {
  [CashVoucherType.RECEIPT]: "PHIẾU THU",
  [CashVoucherType.PAYMENT]: "PHIẾU CHI",
};

const COUNTERPARTY_LABEL: Record<CashVoucherType, string> = {
  [CashVoucherType.RECEIPT]: "Họ tên người nộp tiền",
  [CashVoucherType.PAYMENT]: "Họ tên người nhận tiền",
};

const REASON_LABEL: Record<CashVoucherType, string> = {
  [CashVoucherType.RECEIPT]: "Lý do nộp",
  [CashVoucherType.PAYMENT]: "Lý do chi",
};

function fieldRow(sheet: ExcelJS.Worksheet, row: number, label: string, value: string) {
  sheet.getCell(`A${row}`).value = label;
  sheet.getCell(`A${row}`).font = { bold: true };
  sheet.mergeCells(`B${row}:${LAST_COL}${row}`);
  sheet.getCell(`B${row}`).value = value;
}

/** Phiếu thu (01-TT) / Phiếu chi (02-TT) — in đơn lẻ 1 chứng từ. */
export async function buildCashVoucherWorkbook(
  organizationId: string,
  fiscalYearId: string,
  voucherId: string,
): Promise<ExcelJS.Buffer> {
  const [organization, signers, voucher] = await Promise.all([
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    prisma.cashVoucher.findUniqueOrThrow({ where: { id: voucherId } }),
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

  fieldRow(sheet, row++, COUNTERPARTY_LABEL[voucher.type], voucher.counterparty);
  fieldRow(sheet, row++, REASON_LABEL[voucher.type], voucher.reason);
  fieldRow(sheet, row++, "Tài khoản", ACCOUNT_LABELS[voucher.account]);

  sheet.getCell(`A${row}`).value = "Số tiền";
  sheet.getCell(`A${row}`).font = { bold: true };
  sheet.getCell(`B${row}`).value = Number(voucher.amount);
  sheet.getCell(`B${row}`).numFmt = "#,##0";
  row += 1;

  fieldRow(sheet, row++, "Bằng chữ", amountToVietnameseWords(voucher.amount));
  if (voucher.note) {
    fieldRow(sheet, row++, "Ghi chú", voucher.note);
  }

  row += 2;
  writeSignatureBlock(sheet, row, signers);

  return workbook.xlsx.writeBuffer();
}
