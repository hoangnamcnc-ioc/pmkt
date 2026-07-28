import "server-only";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { resolveAccountingCase } from "@/lib/accounting-case";

/**
 * Xác thực + tải năm tài chính cho Route Handler (khác Server Component: không thể
 * dùng redirect()/notFound() của next/navigation ở đây, phải trả về NextResponse).
 */
export async function requireFiscalYearForApi(organizationId: string, fiscalYearId: string) {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false as const, response: new NextResponse("Unauthorized", { status: 401 }) };
  }

  const membership = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId } },
  });
  if (!membership) {
    return { ok: false as const, response: new NextResponse("Forbidden", { status: 403 }) };
  }

  const fiscalYear = await prisma.fiscalYear.findUnique({ where: { id: fiscalYearId } });
  if (!fiscalYear || fiscalYear.organizationId !== organizationId) {
    return { ok: false as const, response: new NextResponse("Not Found", { status: 404 }) };
  }

  const caseConfig = resolveAccountingCase(fiscalYear.vatMethod, fiscalYear.citMethod);
  return { ok: true as const, fiscalYear, caseConfig };
}
