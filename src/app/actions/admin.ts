"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth";

export type ActionFormState = { error: string } | undefined;

export async function toggleUserLockAction(userId: string): Promise<ActionFormState> {
  const admin = await requireSuperAdmin();
  if (userId === admin.id) {
    return { error: "Không thể tự khóa tài khoản của chính mình" };
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) {
    return { error: "Không tìm thấy tài khoản" };
  }

  await prisma.user.update({
    where: { id: userId },
    data: { isLocked: !target.isLocked },
  });

  revalidatePath("/quan-tri");
  return undefined;
}

export async function deleteUserAction(userId: string): Promise<ActionFormState> {
  const admin = await requireSuperAdmin();
  if (userId === admin.id) {
    return { error: "Không thể tự xóa tài khoản của chính mình" };
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) {
    return { error: "Không tìm thấy tài khoản" };
  }

  await prisma.user.delete({ where: { id: userId } });

  revalidatePath("/quan-tri");
  return undefined;
}
