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
import { InventoryVoucherType } from "@/generated/prisma/enums";

const FORM_CODE: Record<InventoryVoucherType, string> = {
  [InventoryVoucherType.IN]: "01-VT",
  [InventoryVoucherType.OUT]: "02-VT",
};

const TITLE: Record<InventoryVoucherType, string> = {
  [InventoryVoucherType.IN]: "PHIẾU NHẬP KHO",
  [InventoryVoucherType.OUT]: "PHIẾU XUẤT KHO",
};

function FieldRow(opts: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: "row", marginTop: 4 }}>
      <Text style={[commonStyles.bold, { width: 160 }]}>{opts.label}:</Text>
      <Text style={opts.bold ? commonStyles.bold : undefined}>{opts.value}</Text>
    </View>
  );
}

/** Phiếu nhập kho (01-VT) / Phiếu xuất kho (02-VT) — in đơn lẻ 1 chứng từ. */
export async function buildInventoryVoucherPdf(
  organizationId: string,
  fiscalYearId: string,
  voucherId: string,
): Promise<Buffer> {
  const [organization, signers, voucher] = await Promise.all([
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    prisma.inventoryVoucher.findUniqueOrThrow({
      where: { id: voucherId },
      include: { inventoryItem: true },
    }),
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
        <FieldRow label="Tên vật tư, hàng hóa" value={voucher.inventoryItem.name} />
        <FieldRow label="Đơn vị tính" value={voucher.inventoryItem.unit} />
        <FieldRow label="Số lượng" value={formatAmount(voucher.quantity)} />
        <FieldRow label="Đơn giá" value={formatAmount(voucher.unitCost)} />
        <FieldRow label="Thành tiền" value={`${formatAmount(Number(voucher.totalAmount))} đ`} bold />
        <FieldRow label="Bằng chữ" value={amountToVietnameseWords(voucher.totalAmount)} />
        {voucher.note && <FieldRow label="Ghi chú" value={voucher.note} />}
      </View>

      <SignatureBlock accountant={signers.accountant} legalRep={signers.legalRep} />
    </PdfDocument>
  );

  return renderPdfBuffer(doc);
}
