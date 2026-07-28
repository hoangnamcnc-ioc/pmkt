/**
 * Sinh số hiệu chứng từ dạng "PT-000001". `existingCount` là số chứng từ cùng loại
 * đã có trong năm tài chính (đếm qua Prisma tại thời điểm tạo) — đủ dùng cho quy mô
 * một kế toán nhập liệu tuần tự của doanh nghiệp siêu nhỏ.
 */
export function nextVoucherNumber(prefix: string, existingCount: number): string {
  const sequence = existingCount + 1;
  return `${prefix}-${String(sequence).padStart(6, "0")}`;
}
