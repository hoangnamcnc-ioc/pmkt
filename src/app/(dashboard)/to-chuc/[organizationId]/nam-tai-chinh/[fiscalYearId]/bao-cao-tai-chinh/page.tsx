import { notFound } from "next/navigation";
import { requireFiscalYear } from "@/lib/fiscal-year";
import { getFinancialPosition, getIncomeStatement } from "@/lib/financial-statements";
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

function fmt(value: number) {
  return value.toLocaleString("vi-VN");
}

export default async function FinancialStatementsPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string }>;
}) {
  const { organizationId, fiscalYearId } = await params;
  const { caseConfig, fiscalYear } = await requireFiscalYear(organizationId, fiscalYearId);

  if (!caseConfig.financialStatementsRequired) {
    notFound();
  }

  const [position, income] = await Promise.all([
    getFinancialPosition(fiscalYearId),
    getIncomeStatement(fiscalYearId),
  ]);

  const base = `/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/bao-cao-tai-chinh`;
  const hasPriorPosition = position.prior !== null;
  const priorPosition = position.prior;
  const hasPriorIncome = income.prior !== null;
  const priorIncome = income.prior;

  return (
    <div className="space-y-6">
      <BackLink href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}`} />
      <div>
        <h1 className="text-2xl font-semibold">Báo cáo tài chính</h1>
        <p className="text-sm text-muted-foreground">Năm tài chính {fiscalYear.label}</p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Báo cáo tình hình tài chính (B01-DNSN)</CardTitle>
          <div className="flex gap-2">
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href={`${base}/b01.xlsx`} />}
            >
              Tải Excel
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href={`${base}/b01.pdf`} />}
            >
              Tải PDF
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Tại ngày {position.asOfDate.toLocaleDateString("vi-VN")}
            {hasPriorPosition &&
              ` — so sánh với ${position.priorAsOfDate?.toLocaleDateString("vi-VN")}`}
          </p>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>TÀI SẢN</TableHead>
                <TableHead>Mã số</TableHead>
                <TableHead>Số cuối năm</TableHead>
                {hasPriorPosition && <TableHead>Số đầu năm</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              <Row
                label="Tiền"
                code="110"
                value={position.current.cash}
                prior={priorPosition?.cash}
              />
              <Row
                label="Các khoản nợ phải thu"
                code="120"
                value={position.current.receivables}
                prior={priorPosition?.receivables}
              />
              <Row
                label="Hàng tồn kho"
                code="130"
                value={position.current.inventory}
                prior={priorPosition?.inventory}
              />
              <Row
                label="Tài sản cố định"
                code="140"
                value={position.current.fixedAssets}
                prior={priorPosition?.fixedAssets}
              />
              <Row
                label="Tài sản khác"
                code="150"
                value={position.current.otherAssets}
                prior={priorPosition?.otherAssets}
              />
              <Row
                label="Tổng cộng tài sản"
                code="200"
                value={position.current.totalAssets}
                prior={priorPosition?.totalAssets}
                bold
              />
            </TableBody>
          </Table>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>NGUỒN VỐN</TableHead>
                <TableHead>Mã số</TableHead>
                <TableHead>Số cuối năm</TableHead>
                {hasPriorPosition && <TableHead>Số đầu năm</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              <Row
                label="Các khoản nợ phải trả"
                code="310"
                value={position.current.payables}
                prior={priorPosition?.payables}
              />
              <Row
                label="Thuế và các khoản phải nộp Nhà nước"
                code="320"
                value={position.current.taxesPayable}
                prior={priorPosition?.taxesPayable}
              />
              <Row
                label="Nợ phải trả"
                code="300"
                value={position.current.totalLiabilities}
                prior={priorPosition?.totalLiabilities}
                bold
              />
              <Row
                label="Vốn đầu tư của chủ sở hữu"
                code="410"
                value={position.current.ownerContribution}
                prior={priorPosition?.ownerContribution}
              />
              <Row
                label="Lợi nhuận sau thuế chưa phân phối"
                code="420"
                value={position.current.retainedEarnings}
                prior={priorPosition?.retainedEarnings}
              />
              <Row
                label="Các quỹ thuộc vốn chủ sở hữu"
                code="430"
                value={position.current.funds}
                prior={priorPosition?.funds}
              />
              <Row
                label="Vốn chủ sở hữu"
                code="400"
                value={position.current.totalEquity}
                prior={priorPosition?.totalEquity}
                bold
              />
              <Row
                label="Tổng cộng nguồn vốn"
                code="500"
                value={position.current.totalCapitalSources}
                prior={priorPosition?.totalCapitalSources}
                bold
              />
            </TableBody>
          </Table>

          {position.balanceDifference !== 0 && (
            <p className="text-sm text-destructive">
              Chênh lệch giữa Tổng tài sản (Mã 200) và Tổng nguồn vốn (Mã 500):{" "}
              {fmt(position.balanceDifference)} đ — kiểm tra lại số liệu đã nhập ở các sổ.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Báo cáo kết quả hoạt động kinh doanh (B02-DNSN)</CardTitle>
          <div className="flex gap-2">
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href={`${base}/b02.xlsx`} />}
            >
              Tải Excel
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href={`${base}/b02.pdf`} />}
            >
              Tải PDF
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Chỉ tiêu</TableHead>
                <TableHead>Mã số</TableHead>
                <TableHead>Năm nay</TableHead>
                {hasPriorIncome && <TableHead>Năm trước ({income.priorPeriodLabel})</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              <Row
                label="Doanh thu và thu nhập thuần"
                code="01"
                value={income.current.revenue}
                prior={priorIncome?.revenue}
              />
              <Row
                label="Các khoản chi phí"
                code="02"
                value={income.current.expenses}
                prior={priorIncome?.expenses}
              />
              <Row
                label="Lợi nhuận kế toán trước thuế TNDN"
                code="03"
                value={income.current.profitBeforeTax}
                prior={priorIncome?.profitBeforeTax}
                bold
              />
              <Row
                label="Chi phí thuế TNDN"
                code="10"
                value={income.current.citExpense}
                prior={priorIncome?.citExpense}
              />
              <Row
                label="Lợi nhuận sau thuế TNDN"
                code="20"
                value={income.current.profitAfterTax}
                prior={priorIncome?.profitAfterTax}
                bold
              />
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({
  label,
  code,
  value,
  prior,
  bold,
}: {
  label: string;
  code: string;
  value: number;
  prior?: number;
  bold?: boolean;
}) {
  const cls = bold ? "font-semibold" : "";
  return (
    <TableRow>
      <TableCell className={cls}>{label}</TableCell>
      <TableCell className={cls}>{code}</TableCell>
      <TableCell className={cls}>{fmt(value)}</TableCell>
      {prior !== undefined && <TableCell className={cls}>{fmt(prior)}</TableCell>}
    </TableRow>
  );
}
