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
import { getFixedAssetDepreciation } from "@/lib/fixed-assets";
import { prisma } from "@/lib/db";

type AssetRow = {
  name: string;
  putIntoUseDate: Date;
  originalCost: number;
  rate: number;
  thisYear: number;
  cumulative: number;
  bookValue: number;
};

/** Sổ tài sản cố định — S4b-DNSN (Điều 9, mọi case). */
export async function buildFixedAssetsPdf(
  organizationId: string,
  fiscalYearId: string,
): Promise<Buffer> {
  const [fiscalYear, organization, signers, assets] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.organization.findUniqueOrThrow({ where: { id: organizationId } }),
    getSignerNames(organizationId),
    prisma.fixedAsset.findMany({
      where: { organizationId },
      orderBy: { putIntoUseDate: "asc" },
    }),
  ]);

  const rows: AssetRow[] = await Promise.all(
    assets.map(async (asset) => {
      const dep = await getFixedAssetDepreciation(asset.id, fiscalYearId);
      return {
        name: asset.name,
        putIntoUseDate: asset.putIntoUseDate,
        originalCost: Number(asset.originalCost),
        rate: asset.annualDepreciationRatePercent,
        thisYear: dep.thisYearDepreciation,
        cumulative: dep.cumulativeDepreciation,
        bookValue: dep.bookValue,
      };
    }),
  );

  const doc = (
    <PdfDocument>
      <HeaderBlock
        organizationName={organization.name}
        organizationAddress={organization.address}
        formCode="S4b-DNSN"
      />
      <TitleBlock title="SỔ TÀI SẢN CỐ ĐỊNH" subtitle={`Năm ${fiscalYear.label}`} />
      <LedgerTable<AssetRow>
        columns={[
          { header: "Tên tài sản", width: 2, value: (r) => r.name },
          { header: "Ngày đưa vào SD", width: 1, value: (r) => formatDate(r.putIntoUseDate) },
          { header: "Nguyên giá", width: 1, align: "right", value: (r) => r.originalCost },
          { header: "Tỷ lệ KH/năm (%)", width: 1, align: "right", value: (r) => r.rate },
          { header: "KH trong năm", width: 1, align: "right", value: (r) => r.thisYear },
          { header: "KH lũy kế", width: 1, align: "right", value: (r) => r.cumulative },
          { header: "Giá trị còn lại", width: 1, align: "right", value: (r) => r.bookValue },
        ]}
        rows={rows}
        totalsLabel="Tổng cộng"
        totals={[
          "Tổng cộng",
          "",
          rows.reduce((s, r) => s + r.originalCost, 0),
          "",
          rows.reduce((s, r) => s + r.thisYear, 0),
          rows.reduce((s, r) => s + r.cumulative, 0),
          rows.reduce((s, r) => s + r.bookValue, 0),
        ]}
      />
      <SignatureBlock accountant={signers.accountant} legalRep={signers.legalRep} />
    </PdfDocument>
  );

  return renderPdfBuffer(doc);
}
