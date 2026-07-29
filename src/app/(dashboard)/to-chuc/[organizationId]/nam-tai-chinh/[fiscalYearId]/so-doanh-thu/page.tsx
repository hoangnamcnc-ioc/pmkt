import Link from "next/link";
import { notFound } from "next/navigation";
import { requireFiscalYear } from "@/lib/fiscal-year";
import { prisma } from "@/lib/db";
import { getObligationLedger } from "@/lib/tax-obligation";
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
import { TaxType } from "@/generated/prisma/enums";

export default async function RevenueLedgerPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string }>;
}) {
  const { organizationId, fiscalYearId } = await params;
  const { caseConfig } = await requireFiscalYear(organizationId, fiscalYearId);

  if (caseConfig.article === 8) {
    notFound();
  }

  const base = `/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-doanh-thu`;
  const apiBase = `/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-doanh-thu`;

  const header = (
    <>
      <BackLink href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}`} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">
            Sổ doanh thu bán hàng hóa, dịch vụ ({caseConfig.revenueLedgerForm})
          </h1>
          <p className="text-sm text-muted-foreground">{caseConfig.label}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" nativeButton={false} render={<a href={`${apiBase}/xlsx`} />}>
            Tải Excel
          </Button>
          <Button variant="outline" nativeButton={false} render={<a href={`${apiBase}/pdf`} />}>
            Tải PDF
          </Button>
          <Button variant="outline" nativeButton={false} render={<Link href={`${base}/danh-muc`} />}>
            Danh mục nhóm
          </Button>
          <Button nativeButton={false} render={<Link href={`${base}/moi`} />}>
            + Ghi nhận doanh thu
          </Button>
        </div>
      </div>
    </>
  );

  if (caseConfig.article === 5) {
    const categories = await prisma.revenueCategory.findMany({
      where: { fiscalYearId },
      orderBy: { sortOrder: "asc" },
      include: { entries: { orderBy: { docDate: "asc" } } },
    });

    const groupTotals = categories.map((category) => ({
      vat: category.entries.reduce((s, e) => s + e.vatAmount, 0n),
      cit: category.entries.reduce((s, e) => s + e.citAmount, 0n),
    }));
    const totalVat = groupTotals.reduce((s, g) => s + g.vat, 0n);
    const totalCit = groupTotals.reduce((s, g) => s + g.cit, 0n);

    return (
      <div className="space-y-6">
        {header}
        {categories.map((category, index) => {
          const groupVat = groupTotals[index].vat;
          const groupCit = groupTotals[index].cit;
          const groupAmount = category.entries.reduce((s, e) => s + e.amount, 0n);

          return (
            <Card key={category.id}>
              <CardHeader>
                <CardTitle className="text-base">
                  {category.name} (% GTGT: {category.vatRatePercent ?? 0}, % TNDN:{" "}
                  {category.citRatePercent ?? 0})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <EntryRows entries={category.entries} />
                <div className="mt-2 flex gap-6 text-sm font-medium">
                  <span>Tổng cộng: {groupAmount.toLocaleString("vi-VN")} đ</span>
                  <span>Thuế GTGT: {groupVat.toLocaleString("vi-VN")} đ</span>
                  <span>Thuế TNDN: {groupCit.toLocaleString("vi-VN")} đ</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
        <Card>
          <CardContent className="flex gap-8 pt-6 text-sm font-semibold">
            <span>Tổng số thuế GTGT phải nộp: {totalVat.toLocaleString("vi-VN")} đ</span>
            <span>Tổng số thuế TNDN phải nộp: {totalCit.toLocaleString("vi-VN")} đ</span>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Điều 6 (VAT obligation) hoặc Điều 7 (CIT obligation)
  const taxType = caseConfig.article === 6 ? TaxType.VAT : TaxType.CIT;
  const taxLabel = taxType === TaxType.VAT ? "GTGT" : "TNDN";
  const ledger = await getObligationLedger(fiscalYearId, taxType);

  return (
    <div className="space-y-6">
      {header}

      <Card>
        <CardContent className="grid grid-cols-2 gap-4 pt-6 text-sm sm:grid-cols-4">
          <Stat label={`Thuế ${taxLabel} còn phải nộp đầu kỳ`} value={ledger.opening} />
          <Stat label="Phát sinh trong kỳ" value={ledger.accrued} />
          <Stat label="Đã nộp trong kỳ" value={ledger.paid} />
          <Stat
            label={`Thuế ${taxLabel} còn phải nộp cuối kỳ`}
            value={ledger.closing}
            highlight
          />
        </CardContent>
      </Card>

      {ledger.groups.map((group) => (
        <Card key={group.categoryId}>
          <CardHeader>
            <CardTitle className="text-base">
              {group.categoryName} (% {taxLabel}: {group.ratePercent ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Số hiệu</TableHead>
                  <TableHead>Ngày</TableHead>
                  <TableHead>Diễn giải</TableHead>
                  <TableHead>Số tiền</TableHead>
                  <TableHead>Thuế {taxLabel}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.entries.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell>{e.docNumber}</TableCell>
                    <TableCell>{e.docDate.toLocaleDateString("vi-VN")}</TableCell>
                    <TableCell>{e.description}</TableCell>
                    <TableCell>{e.amount.toLocaleString("vi-VN")}</TableCell>
                    <TableCell>{e.tax.toLocaleString("vi-VN")}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <p className="mt-2 text-sm font-medium">
              Thuế {taxLabel}: {group.totalTax.toLocaleString("vi-VN")} đ
            </p>
          </CardContent>
        </Card>
      ))}

      <div className="text-sm">
        <Link href={`${base}/nop-thue`} className="underline">
          Xem/ghi nhận nộp thuế {taxLabel}
        </Link>
      </div>
    </div>
  );
}

function EntryRows({
  entries,
}: {
  entries: { id: string; docNumber: string; docDate: Date; description: string; amount: bigint }[];
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Số hiệu</TableHead>
          <TableHead>Ngày</TableHead>
          <TableHead>Diễn giải</TableHead>
          <TableHead>Số tiền</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((e) => (
          <TableRow key={e.id}>
            <TableCell>{e.docNumber}</TableCell>
            <TableCell>{e.docDate.toLocaleDateString("vi-VN")}</TableCell>
            <TableCell>{e.description}</TableCell>
            <TableCell>{e.amount.toLocaleString("vi-VN")}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <div>
      <p className="text-muted-foreground">{label}</p>
      <p className={highlight ? "text-lg font-semibold" : "font-medium"}>
        {value.toLocaleString("vi-VN")} đ
      </p>
    </div>
  );
}
