import "server-only";
import { View, Text } from "@react-pdf/renderer";
import {
  PdfDocument,
  HeaderBlock,
  TitleBlock,
  SignatureBlock,
  LedgerTable,
  renderPdfBuffer,
  formatDate,
  formatAmount,
  styles as commonStyles,
} from "@/lib/exports/pdf/pdf-common";
import { getSignerNames } from "@/lib/exports/excel-common";
import { getEquityLedger, EQUITY_ACCOUNT_LABELS, type EquityEntryRow } from "@/lib/equity";
import { prisma } from "@/lib/db";

/** Sổ theo dõi vốn chủ sở hữu — S4d-DNSN (Điều 9, mọi case). */
export async function buildEquityPdf(organizationId: string, fiscalYearId: string): Promise<Buffer> {
  const [fiscalYear, organization, signers, accounts] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    getEquityLedger(fiscalYearId),
  ]);

  const doc = (
    <PdfDocument>
      <HeaderBlock
        organizationName={organization.name}
        organizationAddress={organization.address}
        formCode="S4d-DNSN"
      />
      <TitleBlock title="SỔ THEO DÕI VỐN CHỦ SỞ HỮU" subtitle={`Năm ${fiscalYear.label}`} />

      {accounts.map((account) => (
        <View key={account.accountType} style={{ marginTop: 10 }}>
          <Text style={commonStyles.bold}>{EQUITY_ACCOUNT_LABELS[account.accountType]}</Text>
          <Text>Số dư đầu kỳ: {formatAmount(account.opening)}</Text>
          <LedgerTable<EquityEntryRow>
            columns={[
              { header: "Số hiệu", width: 1, value: (e) => e.docNumber ?? "" },
              { header: "Ngày", width: 1, value: (e) => formatDate(e.docDate) },
              { header: "Diễn giải", width: 2, value: (e) => e.description },
              { header: "Tăng", width: 1, align: "right", value: (e) => (e.increase ? e.increase : "") },
              { header: "Giảm", width: 1, align: "right", value: (e) => (e.decrease ? e.decrease : "") },
            ]}
            rows={account.entries}
          />
          <Text style={commonStyles.bold}>Số dư cuối kỳ: {formatAmount(account.closing)}</Text>
        </View>
      ))}

      <SignatureBlock accountant={signers.accountant} legalRep={signers.legalRep} />
    </PdfDocument>
  );

  return renderPdfBuffer(doc);
}
