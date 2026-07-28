import "server-only";
import { prisma } from "@/lib/db";
import { resolveAccountingCase } from "@/lib/accounting-case";
import { getCashBalance } from "@/lib/cash";
import { getDebtPartnerBalances } from "@/lib/debt";
import { getInventoryLedger } from "@/lib/inventory";
import { getFixedAssetDepreciation } from "@/lib/fixed-assets";
import { getObligationLedger } from "@/lib/tax-obligation";
import { getVatNetPosition } from "@/lib/vat-net-position";
import { getRevenueExpenseLedger } from "@/lib/revenue-expense";
import { getEquityLedger } from "@/lib/equity";
import { TaxType, EquityAccountType } from "@/generated/prisma/enums";
import type { FiscalYear } from "@/generated/prisma/client";

export type FinancialPositionAmounts = {
  cash: number; // 110
  receivables: number; // 120
  inventory: number; // 130
  fixedAssets: number; // 140
  otherAssets: number; // 150
  totalAssets: number; // 200
  payables: number; // 310
  taxesPayable: number; // 320
  totalLiabilities: number; // 300
  ownerContribution: number; // 410
  retainedEarnings: number; // 420
  funds: number; // 430
  totalEquity: number; // 400
  totalCapitalSources: number; // 500
};

export type FinancialPosition = {
  asOfDate: Date;
  current: FinancialPositionAmounts;
  priorAsOfDate: Date | null;
  prior: FinancialPositionAmounts | null;
  balanceDifference: number; // Mã 200 - Mã 500, nên = 0
};

export type IncomeStatementAmounts = {
  revenue: number; // 01
  expenses: number; // 02
  profitBeforeTax: number; // 03
  citExpense: number; // 10
  profitAfterTax: number; // 20
};

export type IncomeStatement = {
  periodLabel: string;
  current: IncomeStatementAmounts;
  priorPeriodLabel: string | null;
  prior: IncomeStatementAmounts | null;
};

/** Năm tài chính liền trước (cùng tổ chức) — dùng cho cột "Số đầu năm/Năm trước". */
export async function getPriorFiscalYear(
  organizationId: string,
  currentFiscalYear: FiscalYear,
): Promise<FiscalYear | null> {
  const candidates = await prisma.fiscalYear.findMany({
    where: { organizationId },
    orderBy: { startDate: "desc" },
  });
  return (
    candidates.find((fy) => fy.startDate.getTime() < currentFiscalYear.startDate.getTime()) ??
    null
  );
}

/** Số dư cuối kỳ nghĩa vụ thuế GTGT có dấu (dương = phải nộp, âm = được khấu trừ/hoàn), tuỳ case. */
async function getVatClosing(fiscalYearId: string, article: 5 | 6 | 7 | 8): Promise<number> {
  if (article === 6) {
    return (await getObligationLedger(fiscalYearId, TaxType.VAT)).closing;
  }
  if (article === 7 || article === 8) {
    return (await getVatNetPosition(fiscalYearId)).closing;
  }
  return 0; // Điều 5: không theo dõi số dư lũy kế
}

/** Số dư cuối kỳ nghĩa vụ thuế TNDN có dấu, tuỳ case. */
async function getCitClosing(fiscalYearId: string, article: 5 | 6 | 7 | 8): Promise<number> {
  if (article === 7) {
    return (await getObligationLedger(fiscalYearId, TaxType.CIT)).closing;
  }
  if (article === 6 || article === 8) {
    return (await getRevenueExpenseLedger(fiscalYearId)).closing;
  }
  return 0; // Điều 5: không theo dõi số dư lũy kế
}

async function computeFinancialPosition(fiscalYearId: string): Promise<FinancialPositionAmounts> {
  const fiscalYear = await prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } });
  const caseConfig = resolveAccountingCase(fiscalYear.vatMethod, fiscalYear.citMethod);
  const organizationId = fiscalYear.organizationId;

  const [cash, debtBalances, inventoryItems, fixedAssets, equityLedger, vatClosing, citClosing] =
    await Promise.all([
      getCashBalance(fiscalYearId),
      getDebtPartnerBalances(fiscalYearId),
      prisma.inventoryItem.findMany({ where: { organizationId } }),
      prisma.fixedAsset.findMany({ where: { organizationId } }),
      getEquityLedger(fiscalYearId),
      getVatClosing(fiscalYearId, caseConfig.article),
      getCitClosing(fiscalYearId, caseConfig.article),
    ]);

  let receivables = 0;
  let payables = 0;
  for (const b of debtBalances.values()) {
    receivables += b.receivableBalance;
    payables += b.payableBalance;
  }

  const inventoryLedgers = await Promise.all(
    inventoryItems.map((item) => getInventoryLedger(item.id, fiscalYearId)),
  );
  const inventory = inventoryLedgers.reduce((s, l) => s + l.closingValue, 0);

  const depreciations = await Promise.all(
    fixedAssets.map((asset) => getFixedAssetDepreciation(asset.id, fiscalYearId)),
  );
  const fixedAssetsBookValue = depreciations.reduce((s, d) => s + d.bookValue, 0);

  // Số dư âm (còn được khấu trừ/hoàn, hoặc nộp thừa) là tài sản, không phải nợ phải trả.
  let taxesPayable = 0;
  let otherAssets = 0;
  if (vatClosing > 0) taxesPayable += vatClosing;
  else otherAssets += -vatClosing;
  if (citClosing > 0) taxesPayable += citClosing;
  else otherAssets += -citClosing;

  const ownerContribution =
    equityLedger.find((e) => e.accountType === EquityAccountType.OWNER_CONTRIBUTION)?.closing ??
    0;
  const retainedEarnings =
    equityLedger.find((e) => e.accountType === EquityAccountType.RETAINED_EARNINGS)?.closing ?? 0;
  const funds = equityLedger.find((e) => e.accountType === EquityAccountType.FUNDS)?.closing ?? 0;

  const totalAssets = cash + receivables + inventory + fixedAssetsBookValue + otherAssets;
  const totalLiabilities = payables + taxesPayable;
  const totalEquity = ownerContribution + retainedEarnings + funds;

  return {
    cash,
    receivables,
    inventory,
    fixedAssets: fixedAssetsBookValue,
    otherAssets,
    totalAssets,
    payables,
    taxesPayable,
    totalLiabilities,
    ownerContribution,
    retainedEarnings,
    funds,
    totalEquity,
    totalCapitalSources: totalLiabilities + totalEquity,
  };
}

/** Báo cáo tình hình tài chính (B01-DNSN). */
export async function getFinancialPosition(fiscalYearId: string): Promise<FinancialPosition> {
  const fiscalYear = await prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } });
  const current = await computeFinancialPosition(fiscalYearId);
  const priorFiscalYear = await getPriorFiscalYear(fiscalYear.organizationId, fiscalYear);
  const prior = priorFiscalYear ? await computeFinancialPosition(priorFiscalYear.id) : null;

  return {
    asOfDate: fiscalYear.endDate,
    current,
    priorAsOfDate: priorFiscalYear?.endDate ?? null,
    prior,
    balanceDifference: current.totalAssets - current.totalCapitalSources,
  };
}

async function computeIncomeStatement(fiscalYearId: string): Promise<IncomeStatementAmounts> {
  const ledger = await getRevenueExpenseLedger(fiscalYearId);
  const profitBeforeTax = ledger.totalRevenue - ledger.totalExpense;
  return {
    revenue: ledger.totalRevenue,
    expenses: ledger.totalExpense,
    profitBeforeTax,
    citExpense: ledger.accrued,
    profitAfterTax: profitBeforeTax - ledger.accrued,
  };
}

/** Báo cáo kết quả hoạt động kinh doanh (B02-DNSN). */
export async function getIncomeStatement(fiscalYearId: string): Promise<IncomeStatement> {
  const fiscalYear = await prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } });
  const current = await computeIncomeStatement(fiscalYearId);
  const priorFiscalYear = await getPriorFiscalYear(fiscalYear.organizationId, fiscalYear);
  const prior = priorFiscalYear ? await computeIncomeStatement(priorFiscalYear.id) : null;

  return {
    periodLabel: fiscalYear.label,
    current,
    priorPeriodLabel: priorFiscalYear?.label ?? null,
    prior,
  };
}
