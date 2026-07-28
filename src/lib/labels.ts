// Nhãn hiển thị dùng chung giữa Server Component và Client Component. File này KHÔNG
// import "server-only" (khác với revenue-expense.ts/equity.ts) để Client Component
// (các form) có thể import trực tiếp mà không kéo theo code chỉ chạy trên server.
import { EquityAccountType, ExpenseCategory } from "@/generated/prisma/enums";

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  MATERIALS: "a) Nguyên liệu, vật liệu, nhiên liệu, năng lượng, hàng hóa",
  LABOR: "b) Tiền lương, tiền công, phụ cấp, bảo hiểm bắt buộc",
  DEPRECIATION: "c) Khấu hao tài sản cố định",
  PURCHASED_SERVICES:
    "d) Dịch vụ mua ngoài (điện, nước, điện thoại, internet, vận chuyển, thuê tài sản, sửa chữa...)",
  INTEREST: "đ) Chi phí trả lãi tiền vay",
  OTHER: "e) Các khoản chi khác",
};

export const EQUITY_ACCOUNT_LABELS: Record<EquityAccountType, string> = {
  OWNER_CONTRIBUTION: "Vốn góp của chủ sở hữu",
  RETAINED_EARNINGS: "Lợi nhuận sau thuế chưa phân phối",
  FUNDS: "Các quỹ thuộc vốn chủ sở hữu",
};
