import "server-only";
import { prisma } from "@/lib/db";

export type DebtEntryRow = {
  id: string;
  docNumber: string;
  docDate: Date;
  description: string;
  receivableIncrease: number;
  receivableCollected: number;
  payableIncrease: number;
  payablePaid: number;
  receivableBalance: number;
  payableBalance: number;
};

export type DebtLedger = {
  rows: DebtEntryRow[];
  receivableBalance: number;
  payableBalance: number;
};

/** Sổ chi tiết thanh toán công nợ (S4a-DNSN) cho một đối tượng công nợ trong 1 năm tài chính. */
export async function getDebtLedger(
  fiscalYearId: string,
  partnerId: string,
): Promise<DebtLedger> {
  const entries = await prisma.debtEntry.findMany({
    where: { fiscalYearId, partnerId },
    orderBy: [{ docDate: "asc" }, { createdAt: "asc" }],
  });

  let receivableBalance = 0;
  let payableBalance = 0;
  const rows: DebtEntryRow[] = entries.map((e) => {
    receivableBalance += Number(e.receivableIncrease) - Number(e.receivableCollected);
    payableBalance += Number(e.payableIncrease) - Number(e.payablePaid);
    return {
      id: e.id,
      docNumber: e.docNumber,
      docDate: e.docDate,
      description: e.description,
      receivableIncrease: Number(e.receivableIncrease),
      receivableCollected: Number(e.receivableCollected),
      payableIncrease: Number(e.payableIncrease),
      payablePaid: Number(e.payablePaid),
      receivableBalance,
      payableBalance,
    };
  });

  return { rows, receivableBalance, payableBalance };
}

/** Số dư công nợ hiện tại của tất cả đối tượng trong 1 năm tài chính (cho trang danh sách). */
export async function getDebtPartnerBalances(
  fiscalYearId: string,
): Promise<Map<string, { receivableBalance: number; payableBalance: number }>> {
  const entries = await prisma.debtEntry.findMany({ where: { fiscalYearId } });
  const balances = new Map<string, { receivableBalance: number; payableBalance: number }>();

  for (const e of entries) {
    const current = balances.get(e.partnerId) ?? { receivableBalance: 0, payableBalance: 0 };
    current.receivableBalance += Number(e.receivableIncrease) - Number(e.receivableCollected);
    current.payableBalance += Number(e.payableIncrease) - Number(e.payablePaid);
    balances.set(e.partnerId, current);
  }

  return balances;
}
