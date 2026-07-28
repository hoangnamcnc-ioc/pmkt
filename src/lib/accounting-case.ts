/**
 * Ánh xạ (phương pháp nộp thuế GTGT × phương pháp nộp thuế TNDN) sang trường hợp
 * áp dụng theo Thông tư 58/2026/TT-BTC (Điều 4.1, Điều 5-8, Điều 10).
 *
 * Đây là module trung tâm — mọi UI/logic quyết định sổ kế toán nào áp dụng,
 * và báo cáo tài chính có bắt buộc nộp hay không, đều tra cứu qua đây thay vì
 * hard-code "case 1/2/3/4" rải rác trong code.
 */
import { CitMethod, VatMethod } from "@/generated/prisma/enums";

export type AccountingArticle = 5 | 6 | 7 | 8;

export type LedgerFormCode =
  | "S1-DNSN" // Sổ doanh thu bán hàng hóa, dịch vụ (Điều 5)
  | "S2a-DNSN" // Sổ doanh thu bán hàng hóa, dịch vụ (Điều 6)
  | "S2b-DNSN" // Sổ chi tiết doanh thu, chi phí (Điều 6, 8)
  | "S2c-DNSN" // Sổ chi tiết vật liệu, dụng cụ, sản phẩm, hàng hóa (Điều 6, 8)
  | "S2d-DNSN" // Sổ chi tiết tiền (Điều 6, 8)
  | "S3a-DNSN" // Sổ doanh thu bán hàng hóa, dịch vụ (Điều 7)
  | "S3b-DNSN"; // Sổ theo dõi nghĩa vụ thuế GTGT (Điều 7, 8)

export const OPTIONAL_LEDGER_FORM_CODES = [
  "S4a-DNSN", // Sổ chi tiết thanh toán công nợ
  "S4b-DNSN", // Sổ tài sản cố định
  "S4c-DNSN", // Sổ theo dõi nghĩa vụ thuế khác
  "S4d-DNSN", // Sổ theo dõi vốn chủ sở hữu
] as const;

export type OptionalLedgerFormCode = (typeof OPTIONAL_LEDGER_FORM_CODES)[number];

export type AccountingCaseConfig = {
  article: AccountingArticle;
  label: string;
  description: string;
  /** Sổ doanh thu bắt buộc — mỗi trường hợp chỉ có đúng 1 sổ doanh thu, khác mẫu số. */
  revenueLedgerForm: LedgerFormCode;
  requiresRevenueExpenseLedger: boolean; // S2b-DNSN
  requiresInventoryLedger: boolean; // S2c-DNSN
  requiresCashLedger: boolean; // S2d-DNSN
  requiresVatObligationLedger: boolean; // S3b-DNSN
  /** Điều 10.1: bắt buộc lập & nộp BCTC chỉ khi nộp TNDN theo thu nhập tính thuế. */
  financialStatementsRequired: boolean;
};

const CASES: Record<VatMethod, Record<CitMethod, AccountingCaseConfig>> = {
  [VatMethod.PERCENT_REVENUE]: {
    [CitMethod.PERCENT_REVENUE]: {
      article: 5,
      label: "Điều 5",
      description:
        "Nộp thuế GTGT và thuế TNDN theo tỷ lệ % trên doanh thu",
      revenueLedgerForm: "S1-DNSN",
      requiresRevenueExpenseLedger: false,
      requiresInventoryLedger: false,
      requiresCashLedger: false,
      requiresVatObligationLedger: false,
      financialStatementsRequired: false,
    },
    [CitMethod.TAXABLE_INCOME]: {
      article: 6,
      label: "Điều 6",
      description:
        "Nộp thuế GTGT theo tỷ lệ % trên doanh thu, nộp thuế TNDN trên thu nhập tính thuế",
      revenueLedgerForm: "S2a-DNSN",
      requiresRevenueExpenseLedger: true,
      requiresInventoryLedger: true,
      requiresCashLedger: true,
      requiresVatObligationLedger: false,
      financialStatementsRequired: true,
    },
  },
  [VatMethod.DEDUCTION]: {
    [CitMethod.PERCENT_REVENUE]: {
      article: 7,
      label: "Điều 7",
      description:
        "Nộp thuế GTGT theo phương pháp khấu trừ, nộp thuế TNDN theo tỷ lệ % trên doanh thu",
      revenueLedgerForm: "S3a-DNSN",
      requiresRevenueExpenseLedger: false,
      requiresInventoryLedger: false,
      requiresCashLedger: false,
      requiresVatObligationLedger: true,
      financialStatementsRequired: false,
    },
    [CitMethod.TAXABLE_INCOME]: {
      article: 8,
      label: "Điều 8",
      description:
        "Nộp thuế GTGT theo phương pháp khấu trừ, nộp thuế TNDN trên thu nhập tính thuế",
      revenueLedgerForm: "S2b-DNSN", // Điều 8 không có sổ doanh thu riêng, dùng S2b làm sổ trung tâm
      requiresRevenueExpenseLedger: true,
      requiresInventoryLedger: true,
      requiresCashLedger: true,
      requiresVatObligationLedger: true,
      financialStatementsRequired: true,
    },
  },
};

export function resolveAccountingCase(
  vatMethod: VatMethod,
  citMethod: CitMethod,
): AccountingCaseConfig {
  return CASES[vatMethod][citMethod];
}

export const VAT_METHOD_LABELS: Record<VatMethod, string> = {
  [VatMethod.PERCENT_REVENUE]: "Theo tỷ lệ % trên doanh thu",
  [VatMethod.DEDUCTION]: "Theo phương pháp khấu trừ",
};

export const CIT_METHOD_LABELS: Record<CitMethod, string> = {
  [CitMethod.PERCENT_REVENUE]: "Theo tỷ lệ % trên doanh thu",
  [CitMethod.TAXABLE_INCOME]: "Trên thu nhập tính thuế",
};
