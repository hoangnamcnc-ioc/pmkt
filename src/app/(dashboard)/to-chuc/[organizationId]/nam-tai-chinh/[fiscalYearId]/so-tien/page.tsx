import { notFound } from "next/navigation";
import { requireFiscalYear } from "@/lib/fiscal-year";
import { prisma } from "@/lib/db";
import { CreateCashVoucherForm } from "@/components/cash/create-cash-voucher-form";
import { CashOpeningBalanceForm } from "@/components/cash/cash-opening-balance-form";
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
import { CashAccount, CashVoucherType } from "@/generated/prisma/enums";

const ACCOUNT_LABELS: Record<CashAccount, string> = {
  [CashAccount.CASH]: "Tiền mặt",
  [CashAccount.BANK]: "Tiền gửi không kỳ hạn",
};

export default async function CashLedgerPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string }>;
}) {
  const { organizationId, fiscalYearId } = await params;
  const { caseConfig } = await requireFiscalYear(organizationId, fiscalYearId);

  if (!caseConfig.requiresCashLedger) {
    notFound();
  }

  const [vouchers, openingBalances] = await Promise.all([
    prisma.cashVoucher.findMany({
      where: { fiscalYearId },
      orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    }),
    prisma.cashOpeningBalance.findMany({ where: { fiscalYearId } }),
  ]);

  const summary = (Object.values(CashAccount) as CashAccount[]).map((account) => {
    const opening = openingBalances.find((b) => b.account === account)?.amount ?? 0n;
    const inAccount = vouchers.filter((v) => v.account === account);
    const totalIn = inAccount
      .filter((v) => v.type === CashVoucherType.RECEIPT)
      .reduce((s, v) => s + v.amount, 0n);
    const totalOut = inAccount
      .filter((v) => v.type === CashVoucherType.PAYMENT)
      .reduce((s, v) => s + v.amount, 0n);
    return { account, opening, totalIn, totalOut, balance: opening + totalIn - totalOut };
  });

  return (
    <div className="space-y-6">
      <BackLink href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}`} />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Sổ chi tiết tiền (S2d-DNSN)</h1>
        <div className="flex gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <a
                href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-tien/xlsx`}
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
                href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-tien/pdf`}
              />
            }
          >
            Tải PDF
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {summary.map((s) => (
          <Card key={s.account}>
            <CardHeader>
              <CardTitle className="text-base">{ACCOUNT_LABELS[s.account]}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p>Số dư đầu kỳ: {s.opening.toLocaleString("vi-VN")} đ</p>
              <p>Thu/Nhận vào: {s.totalIn.toLocaleString("vi-VN")} đ</p>
              <p>Chi/Rút ra: {s.totalOut.toLocaleString("vi-VN")} đ</p>
              <p className="font-semibold">Tồn: {s.balance.toLocaleString("vi-VN")} đ</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Số dư đầu kỳ</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {(Object.values(CashAccount) as CashAccount[]).map((account) => (
            <CashOpeningBalanceForm
              key={account}
              organizationId={organizationId}
              fiscalYearId={fiscalYearId}
              account={account}
              label={ACCOUNT_LABELS[account]}
              defaultAmount={Number(
                openingBalances.find((b) => b.account === account)?.amount ?? 0n,
              )}
            />
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Chứng từ</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Số phiếu</TableHead>
                <TableHead>Ngày</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead>Tài khoản</TableHead>
                <TableHead>Diễn giải</TableHead>
                <TableHead>Số tiền</TableHead>
                <TableHead>In phiếu</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vouchers.map((v) => (
                <TableRow key={v.id}>
                  <TableCell>{v.voucherNumber}</TableCell>
                  <TableCell>{v.date.toLocaleDateString("vi-VN")}</TableCell>
                  <TableCell>
                    <Badge variant={v.type === CashVoucherType.RECEIPT ? "default" : "secondary"}>
                      {v.type === CashVoucherType.RECEIPT ? "Thu" : "Chi"}
                    </Badge>
                  </TableCell>
                  <TableCell>{ACCOUNT_LABELS[v.account]}</TableCell>
                  <TableCell>
                    {v.reason} — {v.counterparty}
                  </TableCell>
                  <TableCell>{v.amount.toLocaleString("vi-VN")}</TableCell>
                  <TableCell className="space-x-2 whitespace-nowrap">
                    <a
                      className="underline"
                      href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-tien/${v.id}/xlsx`}
                    >
                      Excel
                    </a>
                    <a
                      className="underline"
                      href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-tien/${v.id}/pdf`}
                    >
                      PDF
                    </a>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Lập phiếu thu (01-TT)</CardTitle>
          </CardHeader>
          <CardContent>
            <CreateCashVoucherForm
              organizationId={organizationId}
              fiscalYearId={fiscalYearId}
              type={CashVoucherType.RECEIPT}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Lập phiếu chi (02-TT)</CardTitle>
          </CardHeader>
          <CardContent>
            <CreateCashVoucherForm
              organizationId={organizationId}
              fiscalYearId={fiscalYearId}
              type={CashVoucherType.PAYMENT}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
