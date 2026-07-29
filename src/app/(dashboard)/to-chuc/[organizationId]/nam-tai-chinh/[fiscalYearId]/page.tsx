import { notFound } from "next/navigation";
import Link from "next/link";
import { requireMembership } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  resolveAccountingCase,
  OPTIONAL_LEDGER_FORM_CODES,
  VAT_METHOD_LABELS,
  CIT_METHOD_LABELS,
} from "@/lib/accounting-case";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BackLink } from "@/components/ui/back-link";

const LEDGER_FORM_LABELS: Record<string, string> = {
  "S1-DNSN": "Sổ doanh thu bán hàng hóa, dịch vụ",
  "S2a-DNSN": "Sổ doanh thu bán hàng hóa, dịch vụ",
  "S2b-DNSN": "Sổ chi tiết doanh thu, chi phí",
  "S2c-DNSN": "Sổ chi tiết vật liệu, dụng cụ, sản phẩm, hàng hóa",
  "S2d-DNSN": "Sổ chi tiết tiền",
  "S3a-DNSN": "Sổ doanh thu bán hàng hóa, dịch vụ",
  "S3b-DNSN": "Sổ theo dõi nghĩa vụ thuế GTGT",
  "S4a-DNSN": "Sổ chi tiết thanh toán công nợ",
  "S4b-DNSN": "Sổ tài sản cố định",
  "S4c-DNSN": "Sổ theo dõi nghĩa vụ thuế khác",
  "S4d-DNSN": "Sổ theo dõi vốn chủ sở hữu",
};

const LEDGER_ROUTES: Record<string, string> = {
  "S1-DNSN": "so-doanh-thu",
  "S2a-DNSN": "so-doanh-thu",
  "S3a-DNSN": "so-doanh-thu",
  "S2b-DNSN": "so-doanh-thu-chi-phi",
  "S2c-DNSN": "so-vat-tu",
  "S2d-DNSN": "so-tien",
  "S3b-DNSN": "so-thue-gtgt",
};

// Sổ tùy chọn (Điều 9) — route cố định, không phụ thuộc case.
const OPTIONAL_LEDGER_ROUTES: Record<string, string> = {
  "S4a-DNSN": "so-cong-no",
  "S4b-DNSN": "so-tscd",
  "S4c-DNSN": "so-thue-khac",
  "S4d-DNSN": "so-von-chu-so-huu",
};

export default async function FiscalYearDetailPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string }>;
}) {
  const { organizationId, fiscalYearId } = await params;
  const { membership } = await requireMembership(organizationId);

  const fiscalYear = await prisma.fiscalYear.findUnique({
    where: { id: fiscalYearId },
  });

  if (!fiscalYear || fiscalYear.organizationId !== organizationId) {
    notFound();
  }

  const caseConfig = resolveAccountingCase(fiscalYear.vatMethod, fiscalYear.citMethod);
  const requiredLedgers = [
    caseConfig.revenueLedgerForm,
    caseConfig.requiresRevenueExpenseLedger && "S2b-DNSN",
    caseConfig.requiresInventoryLedger && "S2c-DNSN",
    caseConfig.requiresCashLedger && "S2d-DNSN",
    caseConfig.requiresVatObligationLedger && "S3b-DNSN",
  ].filter((v, i, arr): v is string => typeof v === "string" && arr.indexOf(v) === i);

  return (
    <div className="space-y-6">
      <BackLink href={`/to-chuc/${organizationId}`} />
      <div>
        <p className="text-sm text-muted-foreground">
          {membership.organization.name}
        </p>
        <h1 className="text-2xl font-semibold">Năm tài chính {fiscalYear.label}</h1>
        <p className="text-sm text-muted-foreground">
          {fiscalYear.startDate.toLocaleDateString("vi-VN")} —{" "}
          {fiscalYear.endDate.toLocaleDateString("vi-VN")}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {caseConfig.label} — {caseConfig.description}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="text-muted-foreground">Thuế GTGT: </span>
            {VAT_METHOD_LABELS[fiscalYear.vatMethod]}
          </p>
          <p>
            <span className="text-muted-foreground">Thuế TNDN: </span>
            {CIT_METHOD_LABELS[fiscalYear.citMethod]}
          </p>
          <p>
            <span className="text-muted-foreground">Báo cáo tài chính: </span>
            {caseConfig.financialStatementsRequired
              ? "Bắt buộc lập và nộp (B01-DNSN, B02-DNSN)"
              : "Không bắt buộc nộp cho cơ quan nhà nước"}
          </p>
          <div className="flex flex-wrap gap-2">
            {caseConfig.financialStatementsRequired && (
              <Button
                size="sm"
                nativeButton={false}
                render={
                  <Link
                    href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/bao-cao-tai-chinh`}
                  />
                }
              >
                Xem báo cáo tài chính
              </Button>
            )}
            {caseConfig.article !== 5 && (
              <Button
                size="sm"
                variant="outline"
                nativeButton={false}
                render={
                  <Link
                    href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-du-dau-ky`}
                  />
                }
              >
                Số dư đầu kỳ (Điều 11)
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sổ kế toán bắt buộc</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {requiredLedgers.map((code) => {
            const route = LEDGER_ROUTES[code];
            if (!route) {
              return (
                <Badge key={code} variant="default">
                  {code} — {LEDGER_FORM_LABELS[code]}
                </Badge>
              );
            }
            return (
              <Link
                key={code}
                href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/${route}`}
              >
                <Badge variant="default" className="cursor-pointer hover:opacity-80">
                  {code} — {LEDGER_FORM_LABELS[code]}
                </Badge>
              </Link>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sổ kế toán tùy chọn (Điều 9)</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {OPTIONAL_LEDGER_FORM_CODES.map((code) => {
            const route = OPTIONAL_LEDGER_ROUTES[code];
            return (
              <Link
                key={code}
                href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/${route}`}
              >
                <Badge variant="outline" className="cursor-pointer hover:opacity-80">
                  {code} — {LEDGER_FORM_LABELS[code]}
                </Badge>
              </Link>
            );
          })}
        </CardContent>
      </Card>

    </div>
  );
}
