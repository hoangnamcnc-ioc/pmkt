import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function OrganizationListPage() {
  const user = await requireUser();

  const memberships = await prisma.membership.findMany({
    where: { userId: user.id },
    include: { organization: true },
    orderBy: { organization: { name: "asc" } },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Tổ chức của bạn</h1>
        <Button nativeButton={false} render={<Link href="/to-chuc/moi" />}>
          + Tạo tổ chức mới
        </Button>
      </div>

      {memberships.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Bạn chưa thuộc tổ chức nào. Tạo tổ chức đầu tiên để bắt đầu.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {memberships.map((m) => (
            <Link key={m.id} href={`/to-chuc/${m.organizationId}`}>
              <Card className="transition-colors hover:bg-muted/50">
                <CardHeader>
                  <CardTitle>{m.organization.name}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  {m.organization.taxCode && <p>MST: {m.organization.taxCode}</p>}
                  <p>Vai trò của bạn: {roleLabel(m.role)}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function roleLabel(role: string) {
  switch (role) {
    case "OWNER":
      return "Chủ sở hữu";
    case "ACCOUNTANT":
      return "Kế toán";
    case "LEGAL_REP":
      return "Người đại diện theo pháp luật";
    default:
      return "Chỉ xem";
  }
}
