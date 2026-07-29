import { notFound } from "next/navigation";
import { requireFiscalYear } from "@/lib/fiscal-year";
import { getVatNetPosition } from "@/lib/vat-net-position";
import { CreateVatTransactionForm } from "@/components/vat/create-vat-transaction-form";
import { VatPaymentRefundForm } from "@/components/vat/vat-payment-refund-form";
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
import { Badge } from "@/components/ui/badge";
import { VatDirection } from "@/generated/prisma/enums";

function formatSigned(value: number) {
  const abs = Math.abs(value).toLocaleString("vi-VN");
  if (value > 0) return `${abs} đ (còn phải nộp)`;
  if (value < 0) return `${abs} đ (còn được khấu trừ/hoàn)`;
  return "0 đ";
}

export default async function VatLedgerPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string }>;
}) {
  const { organizationId, fiscalYearId } = await params;
  const { caseConfig } = await requireFiscalYear(organizationId, fiscalYearId);

  if (!caseConfig.requiresVatObligationLedger) {
    notFound();
  }

  const position = await getVatNetPosition(fiscalYearId);

  return (
    <div className="space-y-6">
      <BackLink href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}`} />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Sổ theo dõi nghĩa vụ thuế GTGT (S3b-DNSN)</h1>
        <div className="flex gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <a
                href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-thue-gtgt/xlsx`}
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
                href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-thue-gtgt/pdf`}
              />
            }
          >
            Tải PDF
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="grid grid-cols-2 gap-4 pt-6 text-sm sm:grid-cols-3">
          <Stat label="Số dư đầu kỳ" value={formatSigned(position.opening)} />
          <Stat
            label="Thuế GTGT đầu vào được khấu trừ"
            value={`${position.totalInput.toLocaleString("vi-VN")} đ`}
          />
          <Stat
            label="Thuế GTGT đầu ra"
            value={`${position.totalOutput.toLocaleString("vi-VN")} đ`}
          />
          <Stat label="Đã nộp trong kỳ" value={`${position.paid.toLocaleString("vi-VN")} đ`} />
          <Stat
            label="Đã được hoàn trong kỳ"
            value={`${position.refunded.toLocaleString("vi-VN")} đ`}
          />
          <Stat label="Số dư cuối kỳ" value={formatSigned(position.closing)} highlight />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Giao dịch</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Số hiệu</TableHead>
                <TableHead>Ngày</TableHead>
                <TableHead>Chiều</TableHead>
                <TableHead>Diễn giải</TableHead>
                <TableHead>Số thuế GTGT</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {position.transactions.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>{t.docNumber}</TableCell>
                  <TableCell>{t.docDate.toLocaleDateString("vi-VN")}</TableCell>
                  <TableCell>
                    <Badge variant={t.direction === VatDirection.OUTPUT ? "default" : "secondary"}>
                      {t.direction === VatDirection.OUTPUT ? "Đầu ra" : "Đầu vào"}
                    </Badge>
                  </TableCell>
                  <TableCell>{t.description}</TableCell>
                  <TableCell>{t.vatAmount.toLocaleString("vi-VN")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Ghi thuế GTGT đầu vào</CardTitle>
          </CardHeader>
          <CardContent>
            <CreateVatTransactionForm
              organizationId={organizationId}
              fiscalYearId={fiscalYearId}
              direction={VatDirection.INPUT}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Ghi thuế GTGT đầu ra</CardTitle>
          </CardHeader>
          <CardContent>
            <CreateVatTransactionForm
              organizationId={organizationId}
              fiscalYearId={fiscalYearId}
              direction={VatDirection.OUTPUT}
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Ghi nhận đã nộp</CardTitle>
          </CardHeader>
          <CardContent>
            <VatPaymentRefundForm
              organizationId={organizationId}
              fiscalYearId={fiscalYearId}
              kind="payment"
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Ghi nhận đã được hoàn</CardTitle>
          </CardHeader>
          <CardContent>
            <VatPaymentRefundForm
              organizationId={organizationId}
              fiscalYearId={fiscalYearId}
              kind="refund"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <p className="text-muted-foreground">{label}</p>
      <p className={highlight ? "text-lg font-semibold" : "font-medium"}>{value}</p>
    </div>
  );
}
