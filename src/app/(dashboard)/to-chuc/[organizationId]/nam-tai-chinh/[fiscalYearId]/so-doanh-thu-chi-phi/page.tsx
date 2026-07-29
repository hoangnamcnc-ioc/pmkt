import { notFound } from "next/navigation";
import Link from "next/link";
import { requireFiscalYear } from "@/lib/fiscal-year";
import { getRevenueExpenseLedger, EXPENSE_CATEGORY_LABELS } from "@/lib/revenue-expense";
import { SetCitRateForm } from "@/components/revenue-expense/set-cit-rate-form";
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

export default async function RevenueExpenseLedgerPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string }>;
}) {
  const { organizationId, fiscalYearId } = await params;
  const { caseConfig, fiscalYear } = await requireFiscalYear(organizationId, fiscalYearId);

  if (!caseConfig.requiresRevenueExpenseLedger) {
    notFound();
  }

  const ledger = await getRevenueExpenseLedger(fiscalYearId);
  const base = `/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-doanh-thu-chi-phi`;
  const apiBase = `/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-doanh-thu-chi-phi`;

  return (
    <div className="space-y-6">
      <BackLink href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}`} />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Sổ chi tiết doanh thu, chi phí (S2b-DNSN)</h1>
        <div className="flex gap-2">
          <Button variant="outline" nativeButton={false} render={<a href={`${apiBase}/xlsx`} />}>
            Tải Excel
          </Button>
          <Button variant="outline" nativeButton={false} render={<a href={`${apiBase}/pdf`} />}>
            Tải PDF
          </Button>
          <Button nativeButton={false} render={<Link href={`${base}/moi`} />}>
            + Ghi nhận
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Thuế suất TNDN</CardTitle>
        </CardHeader>
        <CardContent>
          <SetCitRateForm
            organizationId={organizationId}
            fiscalYearId={fiscalYearId}
            currentRate={fiscalYear.citRatePercent ?? 0}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="grid grid-cols-2 gap-4 pt-6 text-sm sm:grid-cols-4">
          <Stat label="Thuế TNDN còn phải nộp đầu kỳ" value={ledger.opening} />
          <Stat label="Phát sinh trong kỳ" value={ledger.accrued} />
          <Stat label="Đã nộp trong kỳ" value={ledger.paid} />
          <Stat label="Thuế TNDN còn phải nộp cuối kỳ" value={ledger.closing} highlight />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>1. Doanh thu và thu nhập</CardTitle>
        </CardHeader>
        <CardContent>
          <EntryTable entries={ledger.revenueEntries} />
          <p className="mt-2 text-sm font-medium">
            Tổng cộng: {ledger.totalRevenue.toLocaleString("vi-VN")} đ
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>2. Chi phí</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {ledger.expenseGroups.map((group) => (
            <div key={group.category}>
              <p className="mb-2 text-sm font-medium">
                {EXPENSE_CATEGORY_LABELS[group.category]}
              </p>
              <EntryTable entries={group.entries} />
              <p className="mt-1 text-sm text-muted-foreground">
                Cộng: {group.totalAmount.toLocaleString("vi-VN")} đ
              </p>
            </div>
          ))}
          <p className="text-sm font-medium">
            Tổng chi phí: {ledger.totalExpense.toLocaleString("vi-VN")} đ
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 text-sm">
          <p>Thu nhập tính thuế: {ledger.taxableIncome.toLocaleString("vi-VN")} đ</p>
          <p>Thuế suất TNDN: {ledger.citRatePercent}%</p>
        </CardContent>
      </Card>
    </div>
  );
}

function EntryTable({
  entries,
}: {
  entries: { id: string; docNumber: string; docDate: Date; description: string; amount: number }[];
}) {
  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">Chưa có dữ liệu</p>;
  }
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
