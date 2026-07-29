import { notFound } from "next/navigation";
import Link from "next/link";
import { requireFiscalYear } from "@/lib/fiscal-year";
import { OpeningBalancesForm } from "@/components/fiscal-year/opening-balances-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BackLink } from "@/components/ui/back-link";
import { VatMethod } from "@/generated/prisma/enums";

export default async function OpeningBalancesPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string }>;
}) {
  const { organizationId, fiscalYearId } = await params;
  const { fiscalYear, caseConfig } = await requireFiscalYear(organizationId, fiscalYearId);

  if (caseConfig.article === 5) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <BackLink href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}`} />
      <div>
        <h1 className="text-2xl font-semibold">Số dư đầu kỳ (Điều 11)</h1>
        <p className="text-sm text-muted-foreground">
          Áp dụng khi chuyển đổi từ chế độ kế toán theo Thông tư 132/2018/TT-BTC hoặc khi đổi
          phương pháp nộp thuế giữa các năm tài chính — Năm {fiscalYear.label}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Nghĩa vụ thuế GTGT / TNDN</CardTitle>
        </CardHeader>
        <CardContent>
          <OpeningBalancesForm
            organizationId={organizationId}
            fiscalYearId={fiscalYearId}
            defaultVatPayable={Number(fiscalYear.openingVatPayable)}
            defaultCitPayable={Number(fiscalYear.openingCitPayable)}
            allowNegativeVat={fiscalYear.vatMethod === VatMethod.DEDUCTION}
          />
        </CardContent>
      </Card>

      {caseConfig.requiresCashLedger && (
        <Card>
          <CardHeader>
            <CardTitle>Tiền (S2d-DNSN)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-muted-foreground">
              Số dư đầu kỳ tiền mặt/tiền gửi nhập riêng theo từng tài khoản tại Sổ chi tiết
              tiền.
            </p>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-tien`} />}
            >
              Đi tới Sổ chi tiết tiền
            </Button>
          </CardContent>
        </Card>
      )}

      {caseConfig.requiresInventoryLedger && (
        <Card>
          <CardHeader>
            <CardTitle>Vật tư, dụng cụ, sản phẩm, hàng hóa (S2c-DNSN)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-muted-foreground">
              Số dư đầu kỳ (số lượng, đơn giá) nhập riêng cho từng vật tư/hàng hóa, tại trang chi
              tiết của vật tư đó.
            </p>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-vat-tu`} />}
            >
              Đi tới danh sách vật tư, hàng hóa
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Vốn chủ sở hữu (S4d-DNSN)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            Số dư đầu kỳ từng loại vốn (vốn đầu tư của chủ sở hữu, lợi nhuận sau thuế chưa phân
            phối, các quỹ) nhập tại Sổ theo dõi vốn chủ sở hữu.
          </p>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={
              <Link
                href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-von-chu-so-huu`}
              />
            }
          >
            Đi tới Sổ theo dõi vốn chủ sở hữu
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Công nợ (S4a-DNSN)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            Sổ công nợ không có ô số dư đầu kỳ riêng — ghi số dư chuyển sang bằng 1 dòng phát
            sinh &quot;Phải thu tăng&quot; hoặc &quot;Phải trả tăng&quot; ngay tại đầu năm tài
            chính, tại trang chi tiết của từng đối tượng công nợ, với diễn giải gợi ý:{" "}
            <span className="italic">&quot;Số dư chuyển sang từ TT 132/2018&quot;</span>.
          </p>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={
              <Link href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-cong-no`} />
            }
          >
            Đi tới danh sách đối tượng công nợ
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
