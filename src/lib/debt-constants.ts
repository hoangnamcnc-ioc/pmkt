// Tách riêng khỏi actions/debt.ts vì file "use server" chỉ được phép export
// async function — không được export hằng số/kiểu dữ liệu thông thường.
export const DEBT_ENTRY_KINDS = [
  "RECEIVABLE_INCREASE",
  "RECEIVABLE_COLLECTED",
  "PAYABLE_INCREASE",
  "PAYABLE_PAID",
] as const;
export type DebtEntryKind = (typeof DEBT_ENTRY_KINDS)[number];
