import { notFound } from "next/navigation";
import { requireFiscalYear } from "@/lib/fiscal-year";
import { prisma } from "@/lib/db";
import { getDebtLedger } from "@/lib/debt";
import { CreateDebtEntryForm } from "@/components/debt/create-debt-entry-form";
import { Button } from "@/components/ui/button";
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

export default async function DebtPartnerLedgerPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string; partnerId: string }>;
}) {
  const { organizationId, fiscalYearId, partnerId } = await params;
  await requireFiscalYear(organizationId, fiscalYearId);

  const partner = await prisma.debtPartner.findUnique({ where: { id: partnerId } });
  if (!partner || partner.organizationId !== organizationId) {
    notFound();
  }

  const ledger = await getDebtLedger(fiscalYearId, partnerId);

  return (
    <div className="space-y-6">
      <BackLink href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-cong-no`} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{partner.name}</h1>
          {partner.address && (
            <p className="text-sm text-muted-foreground">{partner.address}</p>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <a
                href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-cong-no/${partnerId}/xlsx`}
              />
            }
          >
            Tải Excel
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <a
                href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-cong-no/${partnerId}/pdf`}
              />
            }
          >
            Tải PDF
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="grid grid-cols-2 gap-4 pt-6 text-sm">
          <div>
            <p className="text-muted-foreground">Còn phải thu</p>
            <p className="text-lg font-semibold">
              {ledger.receivableBalance.toLocaleString("vi-VN")} đ
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Còn phải trả</p>
            <p className="text-lg font-semibold">
              {ledger.payableBalance.toLocaleString("vi-VN")} đ
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sổ chi tiết</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Số hiệu</TableHead>
                <TableHead>Ngày</TableHead>
                <TableHead>Diễn giải</TableHead>
                <TableHead>PS thu</TableHead>
                <TableHead>Đã thu</TableHead>
                <TableHead>Còn thu</TableHead>
                <TableHead>PS trả</TableHead>
                <TableHead>Đã trả</TableHead>
                <TableHead>Còn trả</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ledger.rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.docNumber}</TableCell>
                  <TableCell>{r.docDate.toLocaleDateString("vi-VN")}</TableCell>
                  <TableCell>{r.description}</TableCell>
                  <TableCell>
                    {r.receivableIncrease ? r.receivableIncrease.toLocaleString("vi-VN") : ""}
                  </TableCell>
                  <TableCell>
                    {r.receivableCollected ? r.receivableCollected.toLocaleString("vi-VN") : ""}
                  </TableCell>
                  <TableCell>{r.receivableBalance.toLocaleString("vi-VN")}</TableCell>
                  <TableCell>
                    {r.payableIncrease ? r.payableIncrease.toLocaleString("vi-VN") : ""}
                  </TableCell>
                  <TableCell>
                    {r.payablePaid ? r.payablePaid.toLocaleString("vi-VN") : ""}
                  </TableCell>
                  <TableCell>{r.payableBalance.toLocaleString("vi-VN")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ghi nhận phát sinh</CardTitle>
        </CardHeader>
        <CardContent>
          <CreateDebtEntryForm
            organizationId={organizationId}
            fiscalYearId={fiscalYearId}
            partnerId={partnerId}
          />
        </CardContent>
      </Card>
    </div>
  );
}
