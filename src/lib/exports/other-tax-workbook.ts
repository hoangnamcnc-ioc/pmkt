import "server-only";
import ExcelJS from "exceljs";
import { buildLedgerWorkbook, getSignerNames } from "@/lib/exports/excel-common";
import { prisma } from "@/lib/db";

type EntryRow = {
  date: string;
  taxLabel: string;
  taxBase: number | null;
  amount: number;
  note: string;
};

/** Sổ theo dõi nghĩa vụ thuế khác — S4c-DNSN (Điều 9, mọi case). */
export async function buildOtherTaxWorkbook(
  organizationId: string,
  fiscalYearId: string,
): Promise<ExcelJS.Buffer> {
  const [fiscalYear, organization, signers, entries] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    prisma.otherTaxEntry.findMany({ where: { fiscalYearId }, orderBy: { date: "asc" } }),
  ]);

  const rows: EntryRow[] = entries.map((e) => ({
    date: e.date.toLocaleDateString("vi-VN"),
    taxLabel: e.taxLabel,
    taxBase: e.taxBase !== null ? Number(e.taxBase) : null,
    amount: Number(e.amount),
    note: e.note ?? "",
  }));
  const total = rows.reduce((s, r) => s + r.amount, 0);

  return buildLedgerWorkbook<EntryRow>({
    sheetName: "S4c-DNSN",
    formCode: "S4c-DNSN",
    organizationName: organization.name,
    organizationAddress: organization.address,
    title: "SỔ THEO DÕI NGHĨA VỤ THUẾ KHÁC",
    subtitle: `Năm ${fiscalYear.label}`,
    columns: [
      { header: "Ngày", width: 12, value: (r) => r.date },
      { header: "Loại thuế", width: 26, value: (r) => r.taxLabel },
      { header: "Căn cứ tính thuế", width: 18, numeric: true, value: (r) => r.taxBase ?? "" },
      { header: "Số thuế phát sinh", width: 18, numeric: true, value: (r) => r.amount },
      { header: "Ghi chú", width: 24, value: (r) => r.note },
    ],
    rows,
    totals: ["Tổng cộng", "", "", total, ""],
    signers,
  });
}
