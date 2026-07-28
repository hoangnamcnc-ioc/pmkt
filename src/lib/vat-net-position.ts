import "server-only";
import { prisma } from "@/lib/db";
import { TaxType, VatDirection } from "@/generated/prisma/enums";

export type VatTransactionRow = {
  id: string;
  direction: VatDirection;
  docNumber: string;
  docDate: Date;
  description: string;
  vatAmount: number;
};

export type VatNetPosition = {
  /** Số dư đầu kỳ có dấu: dương = còn phải nộp, âm = còn được khấu trừ/hoàn. */
  opening: number;
  totalInput: number;
  totalOutput: number;
  paid: number;
  refunded: number;
  /** Số dư cuối kỳ có dấu, cùng quy ước với `opening`. */
  closing: number;
  transactions: VatTransactionRow[];
};

/**
 * Sổ theo dõi nghĩa vụ thuế GTGT (S3b-DNSN, Điều 7/8 — phương pháp khấu trừ):
 * số dư cuối kỳ = số dư đầu kỳ + (thuế đầu ra - thuế đầu vào được khấu trừ)
 *               - đã nộp trong kỳ + đã được hoàn trong kỳ.
 * Số dư có dấu: dương = còn phải nộp, âm = còn được khấu trừ/hoàn.
 */
export async function getVatNetPosition(fiscalYearId: string): Promise<VatNetPosition> {
  const [fiscalYear, transactions, payments, refunds] = await Promise.all([
    prisma.fiscalYear.findUniqueOrThrow({ where: { id: fiscalYearId } }),
    prisma.vatTransaction.findMany({
      where: { fiscalYearId },
      orderBy: [{ docDate: "asc" }],
    }),
    prisma.taxPayment.findMany({ where: { fiscalYearId, taxType: TaxType.VAT } }),
    prisma.vatRefund.findMany({ where: { fiscalYearId } }),
  ]);

  const totalInput = transactions
    .filter((t) => t.direction === VatDirection.INPUT)
    .reduce((s, t) => s + Number(t.vatAmount), 0);
  const totalOutput = transactions
    .filter((t) => t.direction === VatDirection.OUTPUT)
    .reduce((s, t) => s + Number(t.vatAmount), 0);
  const paid = payments.reduce((s, p) => s + Number(p.amount), 0);
  const refunded = refunds.reduce((s, r) => s + Number(r.amount), 0);
  const opening = Number(fiscalYear.openingVatPayable);
  const closing = opening + (totalOutput - totalInput) - paid + refunded;

  return {
    opening,
    totalInput,
    totalOutput,
    paid,
    refunded,
    closing,
    transactions: transactions.map((t) => ({
      id: t.id,
      direction: t.direction,
      docNumber: t.docNumber,
      docDate: t.docDate,
      description: t.description,
      vatAmount: Number(t.vatAmount),
    })),
  };
}
