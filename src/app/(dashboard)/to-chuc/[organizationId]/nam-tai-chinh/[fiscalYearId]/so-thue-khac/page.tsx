import { requireFiscalYear } from "@/lib/fiscal-year";
import { prisma } from "@/lib/db";
import { CreateOtherTaxEntryForm } from "@/components/other-tax/create-other-tax-entry-form";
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

export default async function OtherTaxLedgerPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string }>;
}) {
  const { organizationId, fiscalYearId } = await params;
  await requireFiscalYear(organizationId, fiscalYearId);

  const entries = await prisma.otherTaxEntry.findMany({
    where: { fiscalYearId },
    orderBy: { date: "asc" },
  });
  const total = entries.reduce((s, e) => s + e.amount, 0n);

  return (
    <div className="space-y-6">
      <BackLink href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}`} />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Sổ theo dõi nghĩa vụ thuế khác (S4c-DNSN)</h1>
        <div className="flex gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <a
                href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-thue-khac/xlsx`}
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
                href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-thue-khac/pdf`}
              />
            }
          >
            Tải PDF
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ngày</TableHead>
                <TableHead>Loại thuế</TableHead>
                <TableHead>Căn cứ tính thuế</TableHead>
                <TableHead>Số thuế phát sinh</TableHead>
                <TableHead>Ghi chú</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>{e.date.toLocaleDateString("vi-VN")}</TableCell>
                  <TableCell>{e.taxLabel}</TableCell>
                  <TableCell>{e.taxBase ? e.taxBase.toLocaleString("vi-VN") : "—"}</TableCell>
                  <TableCell>{e.amount.toLocaleString("vi-VN")}</TableCell>
                  <TableCell>{e.note ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="mt-2 text-sm font-medium">
            Tổng cộng: {total.toLocaleString("vi-VN")} đ
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ghi nhận phát sinh</CardTitle>
        </CardHeader>
        <CardContent>
          <CreateOtherTaxEntryForm organizationId={organizationId} fiscalYearId={fiscalYearId} />
        </CardContent>
      </Card>
    </div>
  );
}
