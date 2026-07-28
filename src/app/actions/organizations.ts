"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser, requireMembership } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { CitMethod, MembershipRole, VatMethod } from "@/generated/prisma/enums";

export type ActionFormState = { error: string } | undefined;

const createOrgSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên doanh nghiệp"),
  taxCode: z.string().trim().optional(),
  address: z.string().trim().optional(),
});

export async function createOrganizationAction(
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const user = await requireUser();

  const parsed = createOrgSchema.safeParse({
    name: formData.get("name"),
    taxCode: formData.get("taxCode") || undefined,
    address: formData.get("address") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const organization = await prisma.organization.create({
    data: {
      ...parsed.data,
      memberships: {
        create: { userId: user.id, role: MembershipRole.OWNER },
      },
    },
  });

  redirect(`/to-chuc/${organization.id}`);
}

const addMemberSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Email không hợp lệ")),
  role: z.enum(MembershipRole),
});

export async function addMemberAction(
  organizationId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  const { user: requester, membership: requesterMembership } = await requireMembership(organizationId);
  if (requesterMembership.role !== MembershipRole.OWNER) {
    return { error: "Chỉ chủ sở hữu tổ chức mới có thể thêm thành viên" };
  }

  if (!checkRateLimit(`add-member:${organizationId}:${requester.id}`, 30, 60 * 60 * 1000)) {
    return { error: "Quá nhiều yêu cầu, vui lòng thử lại sau" };
  }

  const parsed = addMemberSchema.safeParse({
    email: formData.get("email"),
    role: formData.get("role"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const targetUser = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });

  if (!targetUser) {
    return {
      error:
        "Không tìm thấy tài khoản với email này. Người dùng cần đăng ký tài khoản trước.",
    };
  }

  const existing = await prisma.membership.findUnique({
    where: {
      userId_organizationId: { userId: targetUser.id, organizationId },
    },
  });

  if (existing) {
    return { error: "Người dùng này đã là thành viên của tổ chức" };
  }

  await prisma.membership.create({
    data: {
      userId: targetUser.id,
      organizationId,
      role: parsed.data.role,
    },
  });

  revalidatePath(`/to-chuc/${organizationId}`);
  return undefined;
}

const createFiscalYearSchema = z
  .object({
    label: z.string().trim().min(1, "Vui lòng nhập tên năm tài chính"),
    startDate: z.iso.date("Ngày bắt đầu không hợp lệ"),
    endDate: z.iso.date("Ngày kết thúc không hợp lệ"),
    vatMethod: z.enum(VatMethod),
    citMethod: z.enum(CitMethod),
  })
  .refine((data) => new Date(data.startDate) < new Date(data.endDate), {
    message: "Ngày bắt đầu phải trước ngày kết thúc",
    path: ["endDate"],
  });

export async function createFiscalYearAction(
  organizationId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  await requireMembership(organizationId);

  const parsed = createFiscalYearSchema.safeParse({
    label: formData.get("label"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    vatMethod: formData.get("vatMethod"),
    citMethod: formData.get("citMethod"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const existing = await prisma.fiscalYear.findUnique({
    where: {
      organizationId_label: {
        organizationId,
        label: parsed.data.label,
      },
    },
  });

  if (existing) {
    return { error: "Năm tài chính này đã tồn tại" };
  }

  const fiscalYear = await prisma.fiscalYear.create({
    data: {
      organizationId,
      label: parsed.data.label,
      startDate: new Date(parsed.data.startDate),
      endDate: new Date(parsed.data.endDate),
      vatMethod: parsed.data.vatMethod,
      citMethod: parsed.data.citMethod,
    },
  });

  redirect(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYear.id}`);
}

const openingBalanceSchema = z.object({
  openingVatPayable: z.coerce.number(),
  openingCitPayable: z.coerce.number().nonnegative("Số dư đầu kỳ TNDN không được âm"),
});

/**
 * Nhập/sửa số dư đầu kỳ nghĩa vụ thuế GTGT/TNDN theo Điều 11 — khi DN chuyển đổi từ
 * TT 132/2018 hoặc đổi phương pháp thuế giữa các năm tài chính.
 */
export async function setFiscalYearOpeningBalancesAction(
  organizationId: string,
  fiscalYearId: string,
  _prevState: ActionFormState,
  formData: FormData,
): Promise<ActionFormState> {
  await requireMembership(organizationId);

  const fiscalYear = await prisma.fiscalYear.findUnique({ where: { id: fiscalYearId } });
  if (!fiscalYear || fiscalYear.organizationId !== organizationId) {
    return { error: "Năm tài chính không hợp lệ" };
  }

  const parsed = openingBalanceSchema.safeParse({
    openingVatPayable: formData.get("openingVatPayable"),
    openingCitPayable: formData.get("openingCitPayable"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  if (fiscalYear.vatMethod === VatMethod.PERCENT_REVENUE && parsed.data.openingVatPayable < 0) {
    return {
      error:
        "Số dư đầu kỳ GTGT không được âm với phương pháp nộp thuế GTGT theo tỷ lệ % doanh thu",
    };
  }

  await prisma.fiscalYear.update({
    where: { id: fiscalYearId },
    data: {
      openingVatPayable: BigInt(Math.round(parsed.data.openingVatPayable)),
      openingCitPayable: BigInt(Math.round(parsed.data.openingCitPayable)),
    },
  });

  revalidatePath(`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-du-dau-ky`);
  return undefined;
}
