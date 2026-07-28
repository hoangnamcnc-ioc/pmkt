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
import { prisma } from "@/lib/db";
import { resolveAccountingCase } from "@/lib/accounting-case";
import { getObligationLedger } from "@/lib/tax-obligation";
import { TaxType } from "@/generated/prisma/enums";

const styles = StyleSheet.create({
  groupTitle: { fontWeight: "bold", marginTop: 10, marginBottom: 2 },
  summaryLine: { marginTop: 1 },
  summaryLineBold: { fontWeight: "bold", marginTop: 1 },
});

type Entry = { docNumber: string; docDate: Date; description: string; amount: number };

function EntryTable(opts: { rows: Entry[]; totalsLabel: string; totalAmount: number }) {
  return (
    <LedgerTable<Entry>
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

/** Sổ doanh thu bán hàng hóa, dịch vụ — S1/S2a/S3a-DNSN tuỳ case (Điều 5/6/7). */
export async function buildRevenueLedgerPdf(
  organizationId: string,
  fiscalYearId: string,
): Promise<Buffer> {
  const [fiscalYear, organization, signers] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
  ]);
  const caseConfig = resolveAccountingCase(fiscalYear.vatMethod, fiscalYear.citMethod);

  let body: React.ReactNode;

  if (caseConfig.article === 5) {
    const categories = await prisma.revenueCategory.findMany({
      where: { fiscalYearId },
      orderBy: { sortOrder: "asc" },
      include: { entries: { orderBy: { docDate: "asc" } } },
    });

    let totalVat = 0n;
    let totalCit = 0n;

    body = (
      <>
        {categories.map((category) => {
          const groupAmount = category.entries.reduce((sum, e) => sum + e.amount, 0n);
          const groupVat = category.entries.reduce((sum, e) => sum + e.vatAmount, 0n);
          const groupCit = category.entries.reduce((sum, e) => sum + e.citAmount, 0n);
          totalVat += groupVat;
          totalCit += groupCit;
          return (
            <View key={category.id}>
              <Text style={styles.groupTitle}>
                {category.name} (% GTGT: {category.vatRatePercent ?? 0}, % TNDN: {category.citRatePercent ?? 0})
              </Text>
              <EntryTable
                rows={category.entries.map((e) => ({
                  docNumber: e.docNumber,
                  docDate: e.docDate,
                  description: e.description,
                  amount: Number(e.amount),
                }))}
                totalsLabel="Tổng cộng"
                totalAmount={Number(groupAmount)}
              />
              <Text style={styles.summaryLine}>Thuế GTGT: {formatAmount(Number(groupVat))}</Text>
              <Text style={styles.summaryLine}>Thuế TNDN: {formatAmount(Number(groupCit))}</Text>
            </View>
          );
        })}
        <Text style={styles.summaryLineBold}>
          Tổng số thuế GTGT phải nộp: {formatAmount(Number(totalVat))}
        </Text>
        <Text style={styles.summaryLineBold}>
          Tổng số thuế TNDN phải nộp: {formatAmount(Number(totalCit))}
        </Text>
      </>
    );
  } else {
    const taxType = caseConfig.article === 6 ? TaxType.VAT : TaxType.CIT;
    const taxLabel = taxType === TaxType.VAT ? "GTGT" : "TNDN";
    const ledger = await getObligationLedger(fiscalYearId, taxType);

    body = (
      <>
        <Text style={styles.summaryLine}>Còn phải nộp đầu kỳ: {formatAmount(ledger.opening)}</Text>
        <Text style={styles.summaryLine}>Phát sinh trong kỳ: {formatAmount(ledger.accrued)}</Text>
        <Text style={styles.summaryLine}>Đã nộp trong kỳ: {formatAmount(ledger.paid)}</Text>
        <Text style={styles.summaryLineBold}>Còn phải nộp cuối kỳ: {formatAmount(ledger.closing)}</Text>

        {ledger.groups.map((group) => (
          <View key={group.categoryId}>
            <Text style={styles.groupTitle}>
              {group.categoryName} (% {taxLabel}: {group.ratePercent ?? 0})
            </Text>
            <LedgerTable<(typeof group.entries)[number]>
              columns={[
                { header: "Số hiệu", width: 1, value: (r) => r.docNumber },
                { header: "Ngày", width: 1, value: (r) => formatDate(r.docDate) },
                { header: "Diễn giải", width: 2, value: (r) => r.description },
                { header: "Số tiền", width: 1, align: "right", value: (r) => r.amount },
                { header: `Thuế ${taxLabel}`, width: 1, align: "right", value: (r) => r.tax },
              ]}
              rows={group.entries}
              totalsLabel={`Thuế ${taxLabel}`}
              totals={[`Thuế ${taxLabel}`, "", "", "", group.totalTax]}
            />
          </View>
        ))}
      </>
    );
  }

  const doc = (
    <PdfDocument>
      <HeaderBlock
        organizationName={organization.name}
        organizationAddress={organization.address}
        formCode={caseConfig.revenueLedgerForm}
      />
      <TitleBlock title="SỔ DOANH THU BÁN HÀNG HÓA, DỊCH VỤ" subtitle={`Năm ${fiscalYear.label}`} />
      {body}
      <SignatureBlock accountant={signers.accountant} legalRep={signers.legalRep} />
    </PdfDocument>
  );

  return renderPdfBuffer(doc);
}
