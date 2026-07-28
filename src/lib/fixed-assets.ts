import "server-only";
import { prisma } from "@/lib/db";

export type FixedAssetDepreciation = {
  annualFullDepreciation: number;
  thisYearDepreciation: number;
  cumulativeDepreciation: number;
  bookValue: number;
};

function maxDate(a: Date, b: Date): Date {
  return a > b ? a : b;
}
function minDate(a: Date, b: Date): Date {
  return a < b ? a : b;
}

/** Số tháng sử dụng, tính tròn tháng (bao gồm cả tháng bắt đầu và kết thúc), tối đa 12. */
function monthsInService(start: Date, end: Date): number {
  if (start > end) return 0;
  const months =
    (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + 1;
  return Math.min(12, Math.max(0, months));
}

/**
 * Khấu hao TSCĐ (S4b-DNSN) theo phương pháp đường thẳng, tính tròn tháng sử dụng
 * thực tế trong từng năm tài chính, cộng dồn qua các năm tài chính của tổ chức
 * (sắp xếp theo `startDate`) để ra số khấu hao lũy kế tại năm tài chính `fiscalYearId`.
 */
export async function getFixedAssetDepreciation(
  assetId: string,
  fiscalYearId: string,
): Promise<FixedAssetDepreciation> {
  const asset = await prisma.fixedAsset.findUniqueOrThrow({ where: { id: assetId } });
  const targetFiscalYear = await prisma.fiscalYear.findUniqueOrThrow({
    where: { id: fiscalYearId },
  });
  const fiscalYears = await prisma.fiscalYear.findMany({
    where: { organizationId: asset.organizationId },
    orderBy: { startDate: "asc" },
  });

  const originalCost = Number(asset.originalCost);
  const annualFullDepreciation = originalCost * (asset.annualDepreciationRatePercent / 100);

  let cumulative = 0;
  let thisYearDepreciation = 0;

  // Chỉ cộng dồn các năm tài chính THỰC SỰ đứng trước (startDate < năm hiện tại),
  // cộng thêm chính năm hiện tại. Dùng "<" (không phải "<=") để tránh cộng nhầm khi
  // có năm tài chính khác trùng startDate (vd nhiều case test cùng khởi tạo 01/01).
  for (const fy of fiscalYears) {
    const isTarget = fy.id === fiscalYearId;
    if (!isTarget && fy.startDate.getTime() >= targetFiscalYear.startDate.getTime()) {
      continue;
    }

    const serviceStart = maxDate(asset.putIntoUseDate, fy.startDate);
    const serviceEnd = minDate(asset.disposalDate ?? fy.endDate, fy.endDate);
    const months = monthsInService(serviceStart, serviceEnd);

    let yearDepreciation = annualFullDepreciation * (months / 12);
    yearDepreciation = Math.min(yearDepreciation, Math.max(0, originalCost - cumulative));
    cumulative += yearDepreciation;

    if (isTarget) {
      thisYearDepreciation = yearDepreciation;
      break;
    }
  }

  return {
    annualFullDepreciation: Math.round(annualFullDepreciation),
    thisYearDepreciation: Math.round(thisYearDepreciation),
    cumulativeDepreciation: Math.round(cumulative),
    bookValue: Math.round(originalCost - cumulative),
  };
}
