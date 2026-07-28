import "server-only";
import { prisma } from "@/lib/db";
import { TaxType } from "@/generated/prisma/enums";

export type ObligationEntryRow = {
  id: string;
  docNumber: string;
  docDate: Date;
  description: string;
  amount: number;
  tax: number;
};

export type ObligationCategoryGroup = {
  categoryId: string;
  categoryName: string;
  ratePercent: number | null;
  totalAmount: number;
  totalTax: number;
  entries: ObligationEntryRow[];
};

export type ObligationLedger = {
  opening: number;
  groups: ObligationCategoryGroup[];
  accrued: number;
  paid: number;
  closing: number;
  payments: { id: string; date: Date; amount: number; note: string | null }[];
};

/**
 * Sổ theo dõi nghĩa vụ thuế (S2a-DNSN cho GTGT ở Điều 6, S3a-DNSN cho TNDN ở Điều 7):
 * đầu kỳ + phát sinh trong kỳ theo từng nhóm hàng hóa/ngành nghề + đã nộp trong kỳ
 * = cuối kỳ. taxType xác định lấy vatAmount hay citAmount từ RevenueEntry, và rate
 * nào (vatRatePercent/citRatePercent) từ RevenueCategory để hiển thị.
 */
export async function getObligationLedger(
  fiscalYearId: string,
  taxType: TaxType,
): Promise<ObligationLedger> {
  const [fiscalYear, categories, payments] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.revenueCategory.findMany({
      where: { fiscalYearId },
      orderBy: { sortOrder: "asc" },
      include: { entries: { orderBy: [{ docDate: "asc" }] } },
    }),
    prisma.taxPayment.findMany({
      where: { fiscalYearId, taxType },
      orderBy: { date: "asc" },
    }),
  ]);

  const opening = Number(
    taxType === TaxType.VAT ? fiscalYear.openingVatPayable : fiscalYear.openingCitPayable,
  );

  const groups: ObligationCategoryGroup[] = categories.map((category) => {
    const entries = category.entries.map((entry) => ({
      id: entry.id,
      docNumber: entry.docNumber,
      docDate: entry.docDate,
      description: entry.description,
      amount: Number(entry.amount),
      tax: Number(taxType === TaxType.VAT ? entry.vatAmount : entry.citAmount),
    }));

    return {
      categoryId: category.id,
      categoryName: category.name,
      ratePercent: taxType === TaxType.VAT ? category.vatRatePercent : category.citRatePercent,
      totalAmount: entries.reduce((sum, e) => sum + e.amount, 0),
      totalTax: entries.reduce((sum, e) => sum + e.tax, 0),
      entries,
    };
  });

  const accrued = groups.reduce((sum, g) => sum + g.totalTax, 0);
  const paid = payments.reduce((sum, p) => sum + Number(p.amount), 0);

  return {
    opening,
    groups,
    accrued,
    paid,
    closing: opening + accrued - paid,
    payments: payments.map((p) => ({
      id: p.id,
      date: p.date,
      amount: Number(p.amount),
      note: p.note,
    })),
  };
}
