import { notFound } from "next/navigation";
import { requireFiscalYear } from "@/lib/fiscal-year";
import { getObligationLedger } from "@/lib/tax-obligation";
import { RecordTaxPaymentForm } from "@/components/revenue/record-tax-payment-form";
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

export default async function TaxPaymentsPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string }>;
}) {
  const { organizationId, fiscalYearId } = await params;
  const { caseConfig } = await requireFiscalYear(organizationId, fiscalYearId);

  // Điều 5 không theo dõi nghĩa vụ thuế lũy kế; Điều 8 dùng S2b/S3b (Pha 3).
  if (caseConfig.article !== 6 && caseConfig.article !== 7) {
    notFound();
  }

  const taxType = caseConfig.article === 6 ? TaxType.VAT : TaxType.CIT;
  const taxLabel = taxType === TaxType.VAT ? "thuế GTGT" : "thuế TNDN";
  const ledger = await getObligationLedger(fiscalYearId, taxType);
  const backHref = `/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-doanh-thu`;

  return (
    <div className="space-y-6">
      <BackLink href={backHref} />
      <h1 className="text-2xl font-semibold">Ghi nhận nộp {taxLabel}</h1>

      <Card>
        <CardContent className="grid grid-cols-2 gap-4 pt-6 text-sm sm:grid-cols-4">
          <Stat label="Còn phải nộp đầu kỳ" value={ledger.opening} />
          <Stat label="Phát sinh trong kỳ" value={ledger.accrued} />
          <Stat label="Đã nộp trong kỳ" value={ledger.paid} />
          <Stat label="Còn phải nộp cuối kỳ" value={ledger.closing} highlight />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lịch sử nộp thuế</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ngày nộp</TableHead>
                <TableHead>Số tiền</TableHead>
                <TableHead>Ghi chú</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ledger.payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>{p.date.toLocaleDateString("vi-VN")}</TableCell>
                  <TableCell>{p.amount.toLocaleString("vi-VN")}</TableCell>
                  <TableCell>{p.note ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <RecordTaxPaymentForm
            organizationId={organizationId}
            fiscalYearId={fiscalYearId}
            taxType={taxType}
          />
        </CardContent>
      </Card>
    </div>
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
