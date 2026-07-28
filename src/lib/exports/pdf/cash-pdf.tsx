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
import { CashAccount, CashVoucherType } from "@/generated/prisma/enums";
import type { CashVoucher } from "@/generated/prisma/client";

const ACCOUNT_LABELS: Record<CashAccount, string> = {
  [CashAccount.CASH]: "Tiền mặt",
  [CashAccount.BANK]: "Tiền gửi không kỳ hạn",
};

const styles = StyleSheet.create({
  summaryRow: { flexDirection: "row", marginTop: 2 },
  summaryLabel: { fontWeight: "bold" },
  summaryValue: { marginLeft: 8 },
});

/** Sổ chi tiết tiền — S2d-DNSN (Điều 6/8). */
export async function buildCashPdf(organizationId: string, fiscalYearId: string): Promise<Buffer> {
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

  const doc = (
    <PdfDocument>
      <HeaderBlock
        organizationName={organization.name}
        organizationAddress={organization.address}
        formCode="S2d-DNSN"
      />
      <TitleBlock title="SỔ CHI TIẾT TIỀN" subtitle={`Năm ${fiscalYear.label}`} />

      {Object.values(CashAccount).map((account) => {
        const opening = Number(openingBalances.find((b) => b.account === account)?.amount ?? 0n);
        const accountVouchers = vouchers.filter((v) => v.account === account);
        const totalIn = accountVouchers
          .filter((v) => v.type === CashVoucherType.RECEIPT)
          .reduce((s, v) => s + Number(v.amount), 0);
        const totalOut = accountVouchers
          .filter((v) => v.type === CashVoucherType.PAYMENT)
          .reduce((s, v) => s + Number(v.amount), 0);
        return (
          <View key={account} style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{ACCOUNT_LABELS[account]}:</Text>
            <Text style={styles.summaryValue}>Đầu kỳ: {formatAmount(opening)}</Text>
            <Text style={styles.summaryValue}>Thu/Nhận vào: {formatAmount(totalIn)}</Text>
            <Text style={styles.summaryValue}>Chi/Rút ra: {formatAmount(totalOut)}</Text>
            <Text style={styles.summaryValue}>
              Tồn: {formatAmount(opening + totalIn - totalOut)}
            </Text>
          </View>
        );
      })}

      <View style={{ marginTop: 8 }}>
        <LedgerTable<CashVoucher>
          columns={[
            { header: "Số phiếu", width: 1, value: (v) => v.voucherNumber },
            { header: "Ngày", width: 1, value: (v) => formatDate(v.date) },
            { header: "Loại", width: 1, value: (v) => (v.type === CashVoucherType.RECEIPT ? "Thu" : "Chi") },
            { header: "Tài khoản", width: 1, value: (v) => ACCOUNT_LABELS[v.account] },
            { header: "Diễn giải", width: 2, value: (v) => `${v.reason} — ${v.counterparty}` },
            { header: "Số tiền", width: 1, align: "right", value: (v) => Number(v.amount) },
          ]}
          rows={vouchers}
        />
      </View>

      <SignatureBlock accountant={signers.accountant} legalRep={signers.legalRep} />
    </PdfDocument>
  );

  return renderPdfBuffer(doc);
}
