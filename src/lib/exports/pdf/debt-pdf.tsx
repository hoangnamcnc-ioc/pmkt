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
import { getDebtLedger, type DebtEntryRow } from "@/lib/debt";
import { prisma } from "@/lib/db";

type Row = DebtEntryRow | { closing: true; receivableBalance: number; payableBalance: number };

/** Sổ chi tiết thanh toán công nợ — S4a-DNSN, cho 1 đối tượng công nợ. */
export async function buildDebtPdf(
  organizationId: string,
  fiscalYearId: string,
  partnerId: string,
): Promise<Buffer> {
  const [fiscalYear, organization, signers, partner, ledger] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    prisma.debtPartner.findUniqueOrThrow({ where: { id: partnerId } }),
    getDebtLedger(fiscalYearId, partnerId),
  ]);

  const rows: Row[] = [
    ...ledger.rows,
    {
      closing: true,
      receivableBalance: ledger.receivableBalance,
      payableBalance: ledger.payableBalance,
    },
  ];

  const doc = (
    <PdfDocument>
      <HeaderBlock
        organizationName={organization.name}
        organizationAddress={organization.address}
        formCode="S4a-DNSN"
      />
      <TitleBlock
        title="SỔ CHI TIẾT THANH TOÁN CÔNG NỢ"
        subtitle={`${partner.name} — Năm ${fiscalYear.label}`}
      />
      <LedgerTable<Row>
        columns={[
          { header: "Số hiệu", width: 1, value: (r) => ("docNumber" in r ? r.docNumber : "") },
          { header: "Ngày", width: 1, value: (r) => ("docDate" in r ? formatDate(r.docDate) : "") },
          {
            header: "Diễn giải",
            width: 2,
            value: (r) => ("description" in r ? r.description : "Số dư cuối kỳ"),
          },
          { header: "PS phải thu", width: 1, align: "right", value: (r) => ("receivableIncrease" in r && r.receivableIncrease ? r.receivableIncrease : "") },
          { header: "Đã thu", width: 1, align: "right", value: (r) => ("receivableCollected" in r && r.receivableCollected ? r.receivableCollected : "") },
          { header: "Còn thu", width: 1, align: "right", value: (r) => r.receivableBalance },
          { header: "PS phải trả", width: 1, align: "right", value: (r) => ("payableIncrease" in r && r.payableIncrease ? r.payableIncrease : "") },
          { header: "Đã trả", width: 1, align: "right", value: (r) => ("payablePaid" in r && r.payablePaid ? r.payablePaid : "") },
          { header: "Còn trả", width: 1, align: "right", value: (r) => r.payableBalance },
        ]}
        rows={rows}
      />
      <SignatureBlock accountant={signers.accountant} legalRep={signers.legalRep} />
    </PdfDocument>
  );

  return renderPdfBuffer(doc);
}
