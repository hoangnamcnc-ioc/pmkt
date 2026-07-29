import Link from "next/link";
import { requireFiscalYear } from "@/lib/fiscal-year";
import { prisma } from "@/lib/db";
import { getDebtPartnerBalances } from "@/lib/debt";
import { CreateDebtPartnerForm } from "@/components/debt/create-debt-partner-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BackLink } from "@/components/ui/back-link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function DebtLedgerListPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string }>;
}) {
  const { organizationId, fiscalYearId } = await params;
  await requireFiscalYear(organizationId, fiscalYearId);

  const [partners, balances] = await Promise.all([
    prisma.debtPartner.findMany({ where: { organizationId }, orderBy: { name: "asc" } }),
    getDebtPartnerBalances(fiscalYearId),
  ]);

  return (
    <div className="space-y-6">
      <BackLink href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}`} />
      <h1 className="text-2xl font-semibold">Sổ chi tiết thanh toán công nợ (S4a-DNSN)</h1>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Đối tượng</TableHead>
                <TableHead>Còn phải thu</TableHead>
                <TableHead>Còn phải trả</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {partners.map((p) => {
                const balance = balances.get(p.id) ?? {
                  receivableBalance: 0,
                  payableBalance: 0,
                };
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Link
                        href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-cong-no/${p.id}`}
                        className="underline"
                      >
                        {p.name}
                      </Link>
                    </TableCell>
                    <TableCell>{balance.receivableBalance.toLocaleString("vi-VN")} đ</TableCell>
                    <TableCell>{balance.payableBalance.toLocaleString("vi-VN")} đ</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Thêm đối tượng công nợ mới</CardTitle>
        </CardHeader>
        <CardContent>
          <CreateDebtPartnerForm organizationId={organizationId} fiscalYearId={fiscalYearId} />
        </CardContent>
      </Card>
    </div>
  );
}
