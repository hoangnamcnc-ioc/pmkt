import "server-only";
import { View, Text } from "@react-pdf/renderer";
import {
  PdfDocument,
  HeaderBlock,
  TitleBlock,
  SignatureBlock,
  renderPdfBuffer,
  formatDate,
  formatAmount,
  styles as commonStyles,
} from "@/lib/exports/pdf/pdf-common";
import { getSignerNames } from "@/lib/exports/excel-common";
import { amountToVietnameseWords } from "@/lib/vietnamese-number-words";
import { prisma } from "@/lib/db";
import { CashAccount, CashVoucherType } from "@/generated/prisma/enums";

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

function FieldRow(opts: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: "row", marginTop: 4 }}>
      <Text style={[commonStyles.bold, { width: 160 }]}>{opts.label}:</Text>
      <Text style={opts.bold ? commonStyles.bold : undefined}>{opts.value}</Text>
    </View>
  );
}

/** Phiếu thu (01-TT) / Phiếu chi (02-TT) — in đơn lẻ 1 chứng từ. */
export async function buildCashVoucherPdf(
  organizationId: string,
  fiscalYearId: string,
  voucherId: string,
): Promise<Buffer> {
  const [organization, signers, voucher] = await Promise.all([
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    prisma.cashVoucher.findUniqueOrThrow({ where: { id: voucherId } }),
  ]);

  const formCode = FORM_CODE[voucher.type];

  const doc = (
    <PdfDocument>
      <HeaderBlock
        organizationName={organization.name}
        organizationAddress={organization.address}
        formCode={formCode}
      />
      <TitleBlock
        title={TITLE[voucher.type]}
        subtitle={`Số: ${voucher.voucherNumber} — Ngày ${formatDate(voucher.date)}`}
      />

      <View style={{ marginTop: 8 }}>
        <FieldRow label={COUNTERPARTY_LABEL[voucher.type]} value={voucher.counterparty} />
        <FieldRow label={REASON_LABEL[voucher.type]} value={voucher.reason} />
        <FieldRow label="Tài khoản" value={ACCOUNT_LABELS[voucher.account]} />
        <FieldRow label="Số tiền" value={`${formatAmount(Number(voucher.amount))} đ`} bold />
        <FieldRow label="Bằng chữ" value={amountToVietnameseWords(voucher.amount)} />
        {voucher.note && <FieldRow label="Ghi chú" value={voucher.note} />}
      </View>

      <SignatureBlock accountant={signers.accountant} legalRep={signers.legalRep} />
    </PdfDocument>
  );

  return renderPdfBuffer(doc);
}
