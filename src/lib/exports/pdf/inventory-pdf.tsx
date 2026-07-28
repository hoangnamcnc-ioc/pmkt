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
import { getInventoryLedger, type InventoryLedgerRow } from "@/lib/inventory";
import { prisma } from "@/lib/db";

type Row = InventoryLedgerRow | { opening: true } | { closing: true };

/** Sổ chi tiết vật liệu, dụng cụ, sản phẩm, hàng hóa — S2c-DNSN, cho 1 vật tư. */
export async function buildInventoryPdf(
  organizationId: string,
  fiscalYearId: string,
  inventoryItemId: string,
): Promise<Buffer> {
  const [fiscalYear, organization, signers, item, ledger] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    prisma.inventoryItem.findUniqueOrThrow({ where: { id: inventoryItemId } }),
    getInventoryLedger(inventoryItemId, fiscalYearId),
  ]);

  const rows: Row[] = [{ opening: true }, ...ledger.rows, { closing: true }];

  const doc = (
    <PdfDocument>
      <HeaderBlock
        organizationName={organization.name}
        organizationAddress={organization.address}
        formCode="S2c-DNSN"
      />
      <TitleBlock
        title="SỔ CHI TIẾT VẬT LIỆU, DỤNG CỤ, SẢN PHẨM, HÀNG HÓA"
        subtitle={`${item.name} — Đơn vị tính: ${item.unit} — Năm ${fiscalYear.label}`}
      />
      <LedgerTable<Row>
        columns={[
          {
            header: "Số phiếu",
            width: 1,
            value: (r) => ("voucherNumber" in r ? r.voucherNumber : ""),
          },
          { header: "Ngày", width: 1, value: (r) => ("date" in r ? formatDate(r.date) : "") },
          {
            header: "Loại",
            width: 1,
            value: (r) =>
              "opening" in r ? "Số dư đầu kỳ" : "closing" in r ? "Số dư cuối kỳ" : r.type === "IN" ? "Nhập" : "Xuất",
          },
          { header: "Đơn giá", width: 1, align: "right", value: (r) => ("unitCost" in r ? r.unitCost : "") },
          { header: "SL nhập", width: 1, align: "right", value: (r) => ("quantityIn" in r && r.quantityIn ? r.quantityIn : "") },
          { header: "Giá trị nhập", width: 1, align: "right", value: (r) => ("valueIn" in r && r.valueIn ? r.valueIn : "") },
          { header: "SL xuất", width: 1, align: "right", value: (r) => ("quantityOut" in r && r.quantityOut ? r.quantityOut : "") },
          { header: "Giá trị xuất", width: 1, align: "right", value: (r) => ("valueOut" in r && r.valueOut ? r.valueOut : "") },
          {
            header: "Tồn",
            width: 1,
            align: "right",
            value: (r) =>
              "opening" in r ? ledger.openingQuantity : "closing" in r ? ledger.closingQuantity : r.balanceQuantity,
          },
        ]}
        rows={rows}
      />
      <Text style={{ marginTop: 8 }}>
        Giá trị tồn cuối kỳ: {formatAmount(ledger.closingValue)} đ
      </Text>
      <SignatureBlock accountant={signers.accountant} legalRep={signers.legalRep} />
    </PdfDocument>
  );

  return renderPdfBuffer(doc);
}
