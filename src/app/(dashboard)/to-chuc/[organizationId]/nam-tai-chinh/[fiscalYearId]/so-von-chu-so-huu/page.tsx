import { requireFiscalYear } from "@/lib/fiscal-year";
import { getEquityLedger, EQUITY_ACCOUNT_LABELS } from "@/lib/equity";
import { EquityOpeningBalanceForm } from "@/components/equity/equity-opening-balance-form";
import { CreateEquityEntryForm } from "@/components/equity/create-equity-entry-form";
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

export default async function EquityLedgerPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string }>;
}) {
  const { organizationId, fiscalYearId } = await params;
  await requireFiscalYear(organizationId, fiscalYearId);

  const accounts = await getEquityLedger(fiscalYearId);

  return (
    <div className="space-y-6">
      <BackLink href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}`} />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Sổ theo dõi vốn chủ sở hữu (S4d-DNSN)</h1>
        <div className="flex gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <a
                href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-von-chu-so-huu/xlsx`}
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
                href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-von-chu-so-huu/pdf`}
              />
            }
          >
            Tải PDF
          </Button>
        </div>
      </div>

      {accounts.map((account) => (
        <Card key={account.accountType}>
          <CardHeader>
            <CardTitle className="text-base">
              {EQUITY_ACCOUNT_LABELS[account.accountType]}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <EquityOpeningBalanceForm
              organizationId={organizationId}
              fiscalYearId={fiscalYearId}
              accountType={account.accountType}
              label="Số dư đầu kỳ"
              defaultAmount={account.opening}
            />

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Số hiệu</TableHead>
                  <TableHead>Ngày</TableHead>
                  <TableHead>Diễn giải</TableHead>
                  <TableHead>Tăng</TableHead>
                  <TableHead>Giảm</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {account.entries.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell>{e.docNumber ?? "—"}</TableCell>
                    <TableCell>{e.docDate.toLocaleDateString("vi-VN")}</TableCell>
                    <TableCell>{e.description}</TableCell>
                    <TableCell>{e.increase ? e.increase.toLocaleString("vi-VN") : ""}</TableCell>
                    <TableCell>{e.decrease ? e.decrease.toLocaleString("vi-VN") : ""}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <p className="text-sm font-medium">
              Số dư cuối kỳ: {account.closing.toLocaleString("vi-VN")} đ
            </p>
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle>Ghi nhận tăng/giảm</CardTitle>
        </CardHeader>
        <CardContent>
          <CreateEquityEntryForm organizationId={organizationId} fiscalYearId={fiscalYearId} />
        </CardContent>
      </Card>
    </div>
  );
}
