import "server-only";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
  });
  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/dang-nhap");
  }
  return user;
}

export async function requireMembership(organizationId: string) {
  const user = await requireUser();

  const membership = await prisma.membership.findUnique({
    where: {
      userId_organizationId: { userId: user.id, organizationId },
    },
    include: { organization: true },
  });

  if (!membership) {
    redirect("/to-chuc");
  }

  return { user, membership };
}
