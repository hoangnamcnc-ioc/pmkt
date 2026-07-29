import { requireSuperAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { UserRowActions } from "@/components/admin/user-row-actions";
import { BackLink } from "@/components/ui/back-link";

export default async function AdminPage() {
  const admin = await requireSuperAdmin();

  const [users, organizations] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { memberships: true } } },
    }),
    prisma.organization.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        memberships: {
          where: { role: "OWNER" },
          include: { user: true },
          take: 1,
        },
        _count: { select: { memberships: true } },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <BackLink href="/to-chuc" />
      <div>
        <h1 className="text-2xl font-semibold">Quản trị hệ thống</h1>
        <p className="text-sm text-muted-foreground">
          Toàn bộ tài khoản và tổ chức đã đăng ký trên hệ thống.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tài khoản ({users.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Họ tên</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Ngày đăng ký</TableHead>
                <TableHead>Số tổ chức</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    {u.name}
                    {u.isSuperAdmin && (
                      <Badge variant="secondary" className="ml-2">
                        Quản trị viên
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>{u.createdAt.toLocaleDateString("vi-VN")}</TableCell>
                  <TableCell>{u._count.memberships}</TableCell>
                  <TableCell>
                    <Badge variant={u.isLocked ? "destructive" : "default"}>
                      {u.isLocked ? "Đã khóa" : "Đang hoạt động"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {u.id === admin.id ? (
                      <span className="text-sm text-muted-foreground">Tài khoản của bạn</span>
                    ) : (
                      <UserRowActions userId={u.id} isLocked={u.isLocked} />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tổ chức ({organizations.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên tổ chức</TableHead>
                <TableHead>Mã số thuế</TableHead>
                <TableHead>Chủ sở hữu</TableHead>
                <TableHead>Số thành viên</TableHead>
                <TableHead>Ngày tạo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {organizations.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>{o.name}</TableCell>
                  <TableCell>{o.taxCode ?? "—"}</TableCell>
                  <TableCell>
                    {o.memberships[0]
                      ? `${o.memberships[0].user.name} (${o.memberships[0].user.email})`
                      : "—"}
                  </TableCell>
                  <TableCell>{o._count.memberships}</TableCell>
                  <TableCell>{o.createdAt.toLocaleDateString("vi-VN")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
