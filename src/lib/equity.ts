import "server-only";
import { prisma } from "@/lib/db";
import { EquityAccountType } from "@/generated/prisma/enums";
import { EQUITY_ACCOUNT_LABELS } from "@/lib/labels";

export { EQUITY_ACCOUNT_LABELS };

export type EquityEntryRow = {
  id: string;
  docNumber: string | null;
  docDate: Date;
  description: string;
  increase: number;
  decrease: number;
};

export type EquityAccountLedger = {
  accountType: EquityAccountType;
  opening: number;
  entries: EquityEntryRow[];
  totalIncrease: number;
  totalDecrease: number;
  closing: number;
};

/** Sổ theo dõi vốn chủ sở hữu (S4d-DNSN) — số dư đầu kỳ/tăng/giảm/cuối kỳ theo từng loại. */
export async function getEquityLedger(
  fiscalYearId: string,
): Promise<EquityAccountLedger[]> {
  const [openingBalances, entries] = await Promise.all([
    prisma.equityOpeningBalance.findMany({ where: { fiscalYearId } }),
    prisma.equityEntry.findMany({
      where: { fiscalYearId },
      orderBy: [{ docDate: "asc" }],
    }),
  ]);

  const openingByType = new Map(
    openingBalances.map((b) => [b.accountType, Number(b.amount)]),
  );

  return Object.values(EquityAccountType).map((accountType) => {
    const accountEntries = entries
      .filter((e) => e.accountType === accountType)
      .map((e) => ({
        id: e.id,
        docNumber: e.docNumber,
        docDate: e.docDate,
        description: e.description,
        increase: Number(e.increase),
        decrease: Number(e.decrease),
      }));
    const totalIncrease = accountEntries.reduce((s, e) => s + e.increase, 0);
    const totalDecrease = accountEntries.reduce((s, e) => s + e.decrease, 0);
    const opening = openingByType.get(accountType) ?? 0;

    return {
      accountType,
      opening,
      entries: accountEntries,
      totalIncrease,
      totalDecrease,
      closing: opening + totalIncrease - totalDecrease,
    };
  });
}
