import "server-only";
import { View, Text, StyleSheet } from "@react-pdf/renderer";
import {
  PdfDocument,
  HeaderBlock,
  TitleBlock,
  SignatureBlock,
  LedgerTable,
  renderPdfBuffer,
  formatDate,
  formatAmount,
} from "@/lib/exports/pdf/pdf-common";
import { getSignerNames } from "@/lib/exports/excel-common";
import { getRevenueExpenseLedger, EXPENSE_CATEGORY_LABELS } from "@/lib/revenue-expense";
import { prisma } from "@/lib/db";

const styles = StyleSheet.create({
  groupTitle: { fontWeight: "bold", marginTop: 10, marginBottom: 2 },
  sectionTitle: { fontWeight: "bold", marginTop: 12, marginBottom: 2 },
  summaryLine: { marginTop: 1 },
  summaryLineBold: { fontWeight: "bold", marginTop: 1 },
});

type Row = { docNumber: string; docDate: Date; description: string; amount: number };

function EntryTable(opts: { rows: Row[]; totalsLabel: string; totalAmount: number }) {
  return (
    <LedgerTable<Row>
      columns={[
        { header: "Số hiệu", width: 1, value: (r) => r.docNumber },
        { header: "Ngày", width: 1, value: (r) => formatDate(r.docDate) },
        { header: "Diễn giải", width: 3, value: (r) => r.description },
        { header: "Số tiền", width: 1, align: "right", value: (r) => r.amount },
      ]}
      rows={opts.rows}
      totalsLabel={opts.totalsLabel}
      totals={[opts.totalsLabel, "", "", opts.totalAmount]}
    />
  );
}

/** Sổ chi tiết doanh thu, chi phí — S2b-DNSN (Điều 6/8). */
export async function buildRevenueExpensePdf(
  organizationId: string,
  fiscalYearId: string,
): Promise<Buffer> {
  const [fiscalYear, organization, signers, ledger] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    getRevenueExpenseLedger(fiscalYearId),
  ]);

  const doc = (
    <PdfDocument>
      <HeaderBlock
        organizationName={organization.name}
        organizationAddress={organization.address}
        formCode="S2b-DNSN"
      />
      <TitleBlock title="SỔ CHI TIẾT DOANH THU, CHI PHÍ" subtitle={`Năm ${fiscalYear.label}`} />

      <Text style={styles.summaryLine}>Còn phải nộp đầu kỳ: {formatAmount(ledger.opening)}</Text>
      <Text style={styles.summaryLine}>Phát sinh trong kỳ: {formatAmount(ledger.accrued)}</Text>
      <Text style={styles.summaryLine}>Đã nộp trong kỳ: {formatAmount(ledger.paid)}</Text>
      <Text style={styles.summaryLineBold}>Còn phải nộp cuối kỳ: {formatAmount(ledger.closing)}</Text>

      <Text style={styles.sectionTitle}>1. Doanh thu và thu nhập</Text>
      <EntryTable
        rows={ledger.revenueEntries}
        totalsLabel="Tổng cộng"
        totalAmount={ledger.totalRevenue}
      />

      <Text style={styles.sectionTitle}>2. Chi phí</Text>
      {ledger.expenseGroups.map((group) => (
        <View key={group.category}>
          <Text style={styles.groupTitle}>{EXPENSE_CATEGORY_LABELS[group.category]}</Text>
          <EntryTable rows={group.entries} totalsLabel="Cộng" totalAmount={group.totalAmount} />
        </View>
      ))}
      <Text style={styles.summaryLineBold}>Tổng chi phí: {formatAmount(ledger.totalExpense)}</Text>

      <Text style={styles.summaryLine}>Thu nhập tính thuế: {formatAmount(ledger.taxableIncome)}</Text>
      <Text style={styles.summaryLine}>Thuế suất TNDN: {ledger.citRatePercent}%</Text>

      <SignatureBlock accountant={signers.accountant} legalRep={signers.legalRep} />
    </PdfDocument>
  );

  return renderPdfBuffer(doc);
}
