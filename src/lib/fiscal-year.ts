import "server-only";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireMembership } from "@/lib/auth";
import { resolveAccountingCase } from "@/lib/accounting-case";

/**
 * Xác thực thành viên tổ chức + tải năm tài chính + suy ra case áp dụng.
 * Dùng chung cho mọi trang sổ kế toán (Sổ doanh thu, Sổ tiền, Sổ vật tư...).
 */
export async function requireFiscalYear(organizationId: string, fiscalYearId: string) {
  const { user, membership } = await requireMembership(organizationId);

  const fiscalYear = await prisma.fiscalYear.findUnique({ where: { id: fiscalYearId } });

  if (!fiscalYear || fiscalYear.organizationId !== organizationId) {
    notFound();
  }

  const caseConfig = resolveAccountingCase(fiscalYear.vatMethod, fiscalYear.citMethod);

  return { user, membership, fiscalYear, caseConfig };
}

/**
 * Xác thực thành viên tổ chức + tải năm tài chính, trả `null` thay vì gọi notFound()
 * nếu năm tài chính không tồn tại hoặc không thuộc tổ chức — dùng cho Server Action
 * (nơi cần trả `{ error }` thay vì render 404). `requireMembership(organizationId)`
 * chỉ chứng minh người dùng thuộc tổ chức, KHÔNG chứng minh `fiscalYearId` truyền
 * riêng cũng thuộc tổ chức đó — mọi Server Action nhận `fiscalYearId` làm tham số
 * đều phải gọi hàm này (hoặc tự kiểm tra tương đương) trước khi ghi dữ liệu.
 */
export async function requireFiscalYearOwnership(organizationId: string, fiscalYearId: string) {
  await requireMembership(organizationId);

  const fiscalYear = await prisma.fiscalYear.findUnique({ where: { id: fiscalYearId } });

  if (!fiscalYear || fiscalYear.organizationId !== organizationId) {
    return null;
  }

  return fiscalYear;
}
