import "server-only";
import ExcelJS from "exceljs";
import { buildLedgerWorkbook, getSignerNames } from "@/lib/exports/excel-common";
import { getFixedAssetDepreciation } from "@/lib/fixed-assets";
import { prisma } from "@/lib/db";

type AssetRow = {
  name: string;
  putIntoUseDate: string;
  originalCost: number;
  rate: number;
  thisYear: number;
  cumulative: number;
  bookValue: number;
};

/** Sổ tài sản cố định — S4b-DNSN (Điều 9, mọi case). */
export async function buildFixedAssetsWorkbook(
  organizationId: string,
  fiscalYearId: string,
): Promise<ExcelJS.Buffer> {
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
        putIntoUseDate: asset.putIntoUseDate.toLocaleDateString("vi-VN"),
        originalCost: Number(asset.originalCost),
        rate: asset.annualDepreciationRatePercent,
        thisYear: dep.thisYearDepreciation,
        cumulative: dep.cumulativeDepreciation,
        bookValue: dep.bookValue,
      };
    }),
  );

  return buildLedgerWorkbook<AssetRow>({
    sheetName: "S4b-DNSN",
    formCode: "S4b-DNSN",
    organizationName: organization.name,
    organizationAddress: organization.address,
    title: "SỔ TÀI SẢN CỐ ĐỊNH",
    subtitle: `Năm ${fiscalYear.label}`,
    columns: [
      { header: "Tên tài sản", width: 30, value: (r) => r.name },
      { header: "Ngày đưa vào SD", width: 14, value: (r) => r.putIntoUseDate },
      { header: "Nguyên giá", width: 16, numeric: true, value: (r) => r.originalCost },
      { header: "Tỷ lệ KH/năm (%)", width: 14, value: (r) => r.rate },
      { header: "KH trong năm", width: 16, numeric: true, value: (r) => r.thisYear },
      { header: "KH lũy kế", width: 16, numeric: true, value: (r) => r.cumulative },
      { header: "Giá trị còn lại", width: 16, numeric: true, value: (r) => r.bookValue },
    ],
    rows,
    totalsLabel: "Tổng cộng",
    totals: [
      "Tổng cộng",
      "",
      rows.reduce((s, r) => s + r.originalCost, 0),
      "",
      rows.reduce((s, r) => s + r.thisYear, 0),
      rows.reduce((s, r) => s + r.cumulative, 0),
      rows.reduce((s, r) => s + r.bookValue, 0),
    ],
    signers,
  });
}
