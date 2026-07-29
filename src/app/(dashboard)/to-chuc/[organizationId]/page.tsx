import Link from "next/link";
import { requireMembership } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { resolveAccountingCase } from "@/lib/accounting-case";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AddMemberForm } from "@/components/organizations/add-member-form";
import { BackLink } from "@/components/ui/back-link";
import { MembershipRole } from "@/generated/prisma/enums";

export default async function OrganizationDetailPage({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = await params;
  const { membership } = await requireMembership(organizationId);

  const [fiscalYears, memberships] = await Promise.all([
    prisma.fiscalYear.findMany({
      where: { organizationId },
      orderBy: { startDate: "desc" },
    }),
    prisma.membership.findMany({
      where: { organizationId },
      include: { user: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return (
    <div className="space-y-8">
      <BackLink href="/to-chuc" />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{membership.organization.name}</h1>
          {membership.organization.taxCode && (
            <p className="text-sm text-muted-foreground">
              MST: {membership.organization.taxCode}
            </p>
          )}
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Năm tài chính</CardTitle>
          <Button
            size="sm"
            nativeButton={false}
            render={<Link href={`/to-chuc/${organizationId}/nam-tai-chinh/moi`} />}
          >
            + Tạo năm tài chính
          </Button>
        </CardHeader>
        <CardContent>
          {fiscalYears.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Chưa có năm tài chính nào. Tạo năm tài chính để bắt đầu ghi sổ kế toán.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Năm</TableHead>
                  <TableHead>Từ ngày</TableHead>
                  <TableHead>Đến ngày</TableHead>
                  <TableHead>Trường hợp áp dụng</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fiscalYears.map((fy) => {
                  const caseConfig = resolveAccountingCase(fy.vatMethod, fy.citMethod);
                  return (
                    <TableRow key={fy.id}>
                      <TableCell>
                        <Link
                          href={`/to-chuc/${organizationId}/nam-tai-chinh/${fy.id}`}
                          className="font-medium underline"
                        >
                          {fy.label}
                        </Link>
                      </TableCell>
                      <TableCell>{fy.startDate.toLocaleDateString("vi-VN")}</TableCell>
                      <TableCell>{fy.endDate.toLocaleDateString("vi-VN")}</TableCell>
                      <TableCell>{caseConfig.label}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Thành viên</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Họ tên</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Vai trò</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {memberships.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>{m.user.name}</TableCell>
                  <TableCell>{m.user.email}</TableCell>
                  <TableCell>{roleLabel(m.role)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {membership.role === MembershipRole.OWNER && (
            <AddMemberForm organizationId={organizationId} />
          )}
        </CardContent>
      </Card>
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
