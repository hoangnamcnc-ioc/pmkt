import "server-only";
import { Text } from "@react-pdf/renderer";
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
import { getVatNetPosition, type VatTransactionRow } from "@/lib/vat-net-position";
import { prisma } from "@/lib/db";
import { VatDirection } from "@/generated/prisma/enums";

/** Sổ theo dõi nghĩa vụ thuế GTGT — S3b-DNSN (Điều 7/8). */
export async function buildVatPdf(organizationId: string, fiscalYearId: string): Promise<Buffer> {
  const [fiscalYear, organization, signers, position] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    getVatNetPosition(fiscalYearId),
  ]);

  const signedLabel = (v: number) =>
    v > 0
      ? `${formatAmount(v)} (còn phải nộp)`
      : `${formatAmount(Math.abs(v))} (còn được khấu trừ/hoàn)`;

  const doc = (
    <PdfDocument>
      <HeaderBlock
        organizationName={organization.name}
        organizationAddress={organization.address}
        formCode="S3b-DNSN"
      />
      <TitleBlock title="SỔ THEO DÕI NGHĨA VỤ THUẾ GTGT" subtitle={`Năm ${fiscalYear.label}`} />

      <Text style={{ marginTop: 4 }}>
        Số dư đầu kỳ: {position.opening === 0 ? "0" : signedLabel(position.opening)}
      </Text>
      <Text>Thuế GTGT đầu vào được khấu trừ: {formatAmount(position.totalInput)}</Text>
      <Text>Thuế GTGT đầu ra: {formatAmount(position.totalOutput)}</Text>
      <Text>Đã nộp trong kỳ: {formatAmount(position.paid)}</Text>
      <Text>Đã được hoàn trong kỳ: {formatAmount(position.refunded)}</Text>
      <Text style={{ fontWeight: "bold" }}>
        Số dư cuối kỳ: {position.closing === 0 ? "0" : signedLabel(position.closing)}
      </Text>

      <LedgerTable<VatTransactionRow>
        columns={[
          { header: "Số hiệu", width: 1, value: (t) => t.docNumber },
          { header: "Ngày", width: 1, value: (t) => formatDate(t.docDate) },
          { header: "Chiều", width: 1, value: (t) => (t.direction === VatDirection.OUTPUT ? "Đầu ra" : "Đầu vào") },
          { header: "Diễn giải", width: 3, value: (t) => t.description },
          { header: "Số thuế GTGT", width: 1, align: "right", value: (t) => t.vatAmount },
        ]}
        rows={position.transactions}
      />

      <SignatureBlock accountant={signers.accountant} legalRep={signers.legalRep} />
    </PdfDocument>
  );

  return renderPdfBuffer(doc);
}
