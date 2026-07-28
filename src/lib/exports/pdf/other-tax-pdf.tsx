import "server-only";
import {
  PdfDocument,
  HeaderBlock,
  TitleBlock,
  SignatureBlock,
  LedgerTable,
  renderPdfBuffer,
  formatDate,
} from "@/lib/exports/pdf/pdf-common";
import { getSignerNames } from "@/lib/exports/excel-common";
import { prisma } from "@/lib/db";

type EntryRow = {
  date: Date;
  taxLabel: string;
  taxBase: number | null;
  amount: number;
  note: string;
};

/** Sổ theo dõi nghĩa vụ thuế khác — S4c-DNSN (Điều 9, mọi case). */
export async function buildOtherTaxPdf(
  organizationId: string,
  fiscalYearId: string,
): Promise<Buffer> {
  const [fiscalYear, organization, signers, entries] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    prisma.otherTaxEntry.findMany({ where: { fiscalYearId }, orderBy: { date: "asc" } }),
  ]);

  const rows: EntryRow[] = entries.map((e) => ({
    date: e.date,
    taxLabel: e.taxLabel,
    taxBase: e.taxBase !== null ? Number(e.taxBase) : null,
    amount: Number(e.amount),
    note: e.note ?? "",
  }));
  const total = rows.reduce((s, r) => s + r.amount, 0);

  const doc = (
    <PdfDocument>
      <HeaderBlock
        organizationName={organization.name}
        organizationAddress={organization.address}
        formCode="S4c-DNSN"
      />
      <TitleBlock title="SỔ THEO DÕI NGHĨA VỤ THUẾ KHÁC" subtitle={`Năm ${fiscalYear.label}`} />
      <LedgerTable<EntryRow>
        columns={[
          { header: "Ngày", width: 1, value: (r) => formatDate(r.date) },
          { header: "Loại thuế", width: 2, value: (r) => r.taxLabel },
          { header: "Căn cứ tính thuế", width: 1, align: "right", value: (r) => r.taxBase ?? "" },
          { header: "Số thuế phát sinh", width: 1, align: "right", value: (r) => r.amount },
          { header: "Ghi chú", width: 2, value: (r) => r.note },
        ]}
        rows={rows}
        totalsLabel="Tổng cộng"
        totals={["Tổng cộng", "", "", total, ""]}
      />
      <SignatureBlock accountant={signers.accountant} legalRep={signers.legalRep} />
    </PdfDocument>
  );

  return renderPdfBuffer(doc);
}
