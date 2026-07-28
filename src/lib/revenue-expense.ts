import "server-only";
import { prisma } from "@/lib/db";
import { RevenueExpenseEntryType, TaxType, ExpenseCategory } from "@/generated/prisma/enums";
import { EXPENSE_CATEGORY_LABELS } from "@/lib/labels";

export { EXPENSE_CATEGORY_LABELS };

export type RevenueExpenseRow = {
  id: string;
  docNumber: string;
  docDate: Date;
  description: string;
  amount: number;
};

export type ExpenseCategoryGroup = {
  category: ExpenseCategory;
  totalAmount: number;
  entries: RevenueExpenseRow[];
};

export type RevenueExpenseLedger = {
  revenueEntries: RevenueExpenseRow[];
  totalRevenue: number;
  expenseGroups: ExpenseCategoryGroup[];
  totalExpense: number;
  taxableIncome: number;
  citRatePercent: number;
  opening: number;
  accrued: number;
  paid: number;
  closing: number;
};

/**
 * Sổ chi tiết doanh thu, chi phí (S2b-DNSN): doanh thu/thu nhập, chi phí theo 6 nhóm
 * a-e, thu nhập tính thuế, thuế TNDN phát sinh/đã nộp/còn phải nộp cuối kỳ.
 */
export async function getRevenueExpenseLedger(
  fiscalYearId: string,
): Promise<RevenueExpenseLedger> {
  const [fiscalYear, entries, payments] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.revenueExpenseEntry.findMany({
      where: { fiscalYearId },
      orderBy: [{ docDate: "asc" }],
    }),
    prisma.taxPayment.findMany({
      where: { fiscalYearId, taxType: TaxType.CIT },
      orderBy: { date: "asc" },
    }),
  ]);

  const revenueEntries = entries
    .filter((e) => e.type === RevenueExpenseEntryType.REVENUE)
    .map(toRow);
  const totalRevenue = revenueEntries.reduce((s, e) => s + e.amount, 0);

  const expenseCategories = Object.values(ExpenseCategory);
  const expenseGroups: ExpenseCategoryGroup[] = expenseCategories.map((category) => {
    const categoryEntries = entries
      .filter(
        (e) => e.type === RevenueExpenseEntryType.EXPENSE && e.expenseCategory === category,
      )
      .map(toRow);
    return {
      category,
      totalAmount: categoryEntries.reduce((s, e) => s + e.amount, 0),
      entries: categoryEntries,
    };
  });
  const totalExpense = expenseGroups.reduce((s, g) => s + g.totalAmount, 0);

  const taxableIncome = totalRevenue - totalExpense;
  const citRatePercent = fiscalYear.citRatePercent ?? 0;
  const accrued = Math.round(Math.max(0, taxableIncome) * (citRatePercent / 100));
  const paid = payments.reduce((s, p) => s + Number(p.amount), 0);
  const opening = Number(fiscalYear.openingCitPayable);

  return {
    revenueEntries,
    totalRevenue,
    expenseGroups,
    totalExpense,
    taxableIncome,
    citRatePercent,
    opening,
    accrued,
    paid,
    closing: opening + accrued - paid,
  };
}

function toRow(e: {
  id: string;
  docNumber: string;
  docDate: Date;
  description: string;
  amount: bigint;
}): RevenueExpenseRow {
  return {
    id: e.id,
    docNumber: e.docNumber,
    docDate: e.docDate,
    description: e.description,
    amount: Number(e.amount),
  };
}
