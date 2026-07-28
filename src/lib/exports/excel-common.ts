import "server-only";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/db";
import { MembershipRole } from "@/generated/prisma/enums";

const ISSUE_NOTE =
  "(Kèm theo Thông tư số 58/2026/TT-BTC\nngày 25 tháng 5 năm 2026 của Bộ trưởng Bộ Tài chính)";

export async function getSignerNames(organizationId: string) {
  const memberships = await prisma.membership.findMany({
    where: { organizationId },
    include: { user: true },
  });
  const accountant =
    memberships.find((m) => m.role === MembershipRole.ACCOUNTANT)?.user.name ?? "";
  const legalRep = memberships.find((m) => m.role === MembershipRole.LEGAL_REP)?.user.name ?? "";
  return { accountant, legalRep };
}

/** Chữ cái cột Excel từ số thứ tự 1-indexed (1 -> A, 27 -> AA...). */
export function colLetter(n: number): string {
  let s = "";
  let num = n;
  while (num > 0) {
    const rem = (num - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    num = Math.floor((num - 1) / 26);
  }
  return s;
}

/** Khối header góc trên: Đơn vị/Địa chỉ (trái) + hộp "Mẫu số ... kèm theo TT58" (phải). */
export function writeHeaderBlock(
  sheet: ExcelJS.Worksheet,
  opts: {
    organizationName: string;
    organizationAddress: string | null;
    formCode: string;
    lastCol?: string;
  },
) {
  const lastCol = opts.lastCol ?? "E";
  sheet.getCell("A1").value = `ĐƠN VỊ: ${opts.organizationName}`;
  sheet.getCell("A1").font = { bold: true, size: 10 };
  sheet.getCell("A2").value = `Địa chỉ: ${opts.organizationAddress ?? ""}`;
  sheet.getCell("A2").font = { size: 10 };

  sheet.mergeCells(`D1:${lastCol}3`);
  const formCell = sheet.getCell("D1");
  formCell.value = `Mẫu số ${opts.formCode}\n${ISSUE_NOTE}`;
  formCell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  formCell.font = { italic: true, size: 9 };
}

/** Tiêu đề báo cáo (in đậm, căn giữa) + phụ đề (vd "Tại ngày..."). */
export function writeTitleBlock(
  sheet: ExcelJS.Worksheet,
  row: number,
  title: string,
  subtitle: string,
  lastCol = "E",
): number {
  sheet.mergeCells(`A${row}:${lastCol}${row}`);
  const titleCell = sheet.getCell(`A${row}`);
  titleCell.value = title;
  titleCell.font = { bold: true, size: 13 };
  titleCell.alignment = { horizontal: "center" };

  sheet.mergeCells(`A${row + 1}:${lastCol}${row + 1}`);
  const subtitleCell = sheet.getCell(`A${row + 1}`);
  subtitleCell.value = subtitle;
  subtitleCell.alignment = { horizontal: "center" };

  sheet.mergeCells(`A${row + 2}:${lastCol}${row + 2}`);
  const unitCell = sheet.getCell(`A${row + 2}`);
  unitCell.value = "Đơn vị tính: đồng Việt Nam";
  unitCell.alignment = { horizontal: "right" };
  unitCell.font = { italic: true, size: 9 };

  return row + 4;
}

/** Khối chữ ký 3 cột ở cuối biểu mẫu. */
export function writeSignatureBlock(
  sheet: ExcelJS.Worksheet,
  row: number,
  signers: { accountant: string; legalRep: string },
): number {
  sheet.mergeCells(`D${row}:E${row}`);
  sheet.getCell(`D${row}`).value = "Ngày ...... tháng ...... năm ......";
  sheet.getCell(`D${row}`).alignment = { horizontal: "center" };
  sheet.getCell(`D${row}`).font = { italic: true, size: 9 };

  const labelRow = row + 1;
  sheet.getCell(`A${labelRow}`).value = "NGƯỜI LẬP BIỂU";
  sheet.getCell(`A${labelRow}`).font = { bold: true, size: 10 };
  sheet.getCell(`A${labelRow}`).alignment = { horizontal: "center" };

  sheet.mergeCells(`B${labelRow}:C${labelRow}`);
  sheet.getCell(`B${labelRow}`).value = "KẾ TOÁN TRƯỞNG\n(Phụ trách kế toán)";
  sheet.getCell(`B${labelRow}`).font = { bold: true, size: 10 };
  sheet.getCell(`B${labelRow}`).alignment = { horizontal: "center", wrapText: true };

  sheet.mergeCells(`D${labelRow}:E${labelRow}`);
  sheet.getCell(`D${labelRow}`).value = "NGƯỜI ĐẠI DIỆN THEO PHÁP LUẬT";
  sheet.getCell(`D${labelRow}`).font = { bold: true, size: 10 };
  sheet.getCell(`D${labelRow}`).alignment = { horizontal: "center", wrapText: true };

  const noteRow = labelRow + 1;
  sheet.getCell(`A${noteRow}`).value = "(Ký, ghi rõ họ tên)";
  sheet.getCell(`A${noteRow}`).alignment = { horizontal: "center" };
  sheet.getCell(`A${noteRow}`).font = { italic: true, size: 9 };

  sheet.mergeCells(`B${noteRow}:C${noteRow}`);
  sheet.getCell(`B${noteRow}`).value = "(Ký, ghi rõ họ tên)";
  sheet.getCell(`B${noteRow}`).alignment = { horizontal: "center" };
  sheet.getCell(`B${noteRow}`).font = { italic: true, size: 9 };

  sheet.mergeCells(`D${noteRow}:E${noteRow}`);
  sheet.getCell(`D${noteRow}`).value = "(Ký, ghi rõ họ tên, đóng dấu)";
  sheet.getCell(`D${noteRow}`).alignment = { horizontal: "center" };
  sheet.getCell(`D${noteRow}`).font = { italic: true, size: 9 };

  const nameRow = noteRow + 3;
  sheet.getCell(`B${nameRow}`).value = signers.accountant;
  sheet.getCell(`B${nameRow}`).alignment = { horizontal: "center" };
  sheet.mergeCells(`B${nameRow}:C${nameRow}`);

  sheet.getCell(`D${nameRow}`).value = signers.legalRep;
  sheet.getCell(`D${nameRow}`).alignment = { horizontal: "center" };
  sheet.mergeCells(`D${nameRow}:E${nameRow}`);

  return nameRow + 1;
}

export function setStandardColumnWidths(sheet: ExcelJS.Worksheet) {
  sheet.columns = [{ width: 34 }, { width: 10 }, { width: 18 }, { width: 18 }, { width: 4 }];
}

export type LedgerColumn<T> = {
  header: string;
  width?: number;
  align?: "left" | "center" | "right";
  numeric?: boolean;
  value: (row: T) => string | number | null | undefined;
};

/**
 * Dựng 1 workbook cho sổ dạng bảng phẳng (header + tiêu đề + bảng cột tuỳ ý + dòng
 * tổng tuỳ chọn + chữ ký) — dùng chung cho các sổ không có cấu trúc nhóm phức tạp
 * (S2c, S2d, S3b, S4a, S4b, S4c). Khối chữ ký luôn nằm ở cột A-E bất kể bảng rộng
 * hơn (đơn giản hoá, chấp nhận không hoàn toàn khớp mẫu 100% với sổ nhiều cột).
 */
export async function buildLedgerWorkbook<T>(opts: {
  sheetName: string;
  formCode: string;
  organizationName: string;
  organizationAddress: string | null;
  title: string;
  subtitle: string;
  columns: LedgerColumn<T>[];
  rows: T[];
  totalsLabel?: string;
  totals?: (string | number | null | undefined)[];
  signers: { accountant: string; legalRep: string };
}): Promise<ExcelJS.Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(opts.sheetName);
  const lastCol = colLetter(Math.max(opts.columns.length, 5));

  sheet.columns = opts.columns.map((c) => ({ width: c.width ?? 18 }));

  writeHeaderBlock(sheet, {
    organizationName: opts.organizationName,
    organizationAddress: opts.organizationAddress,
    formCode: opts.formCode,
    lastCol,
  });

  let row = writeTitleBlock(sheet, 5, opts.title, opts.subtitle, lastCol);

  opts.columns.forEach((col, i) => {
    const cell = sheet.getCell(row, i + 1);
    cell.value = col.header;
    cell.font = { bold: true };
    cell.alignment = { horizontal: "center", wrapText: true };
  });
  row += 1;

  for (const dataRow of opts.rows) {
    opts.columns.forEach((col, i) => {
      const cell = sheet.getCell(row, i + 1);
      const value = col.value(dataRow);
      cell.value = value ?? "";
      if (col.numeric && typeof value === "number") cell.numFmt = "#,##0";
      cell.alignment = { horizontal: col.align ?? (col.numeric ? "right" : "left") };
    });
    row += 1;
  }

  if (opts.totals) {
    opts.totals.forEach((value, i) => {
      const cell = sheet.getCell(row, i + 1);
      cell.value = value ?? (i === 0 ? opts.totalsLabel : "") ?? "";
      cell.font = { bold: true };
      if (typeof value === "number") cell.numFmt = "#,##0";
    });
    row += 1;
  }

  row += 2;
  writeSignatureBlock(sheet, row, opts.signers);

  return workbook.xlsx.writeBuffer();
}
