import { notFound } from "next/navigation";
import { requireFiscalYear } from "@/lib/fiscal-year";
import { prisma } from "@/lib/db";
import { getInventoryLedger } from "@/lib/inventory";
import { OpeningBalanceForm } from "@/components/inventory/opening-balance-form";
import { CreateInventoryVoucherForm } from "@/components/inventory/create-inventory-voucher-form";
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
import { InventoryVoucherType } from "@/generated/prisma/enums";

export default async function InventoryItemLedgerPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string; itemId: string }>;
}) {
  const { organizationId, fiscalYearId, itemId } = await params;
  const { caseConfig } = await requireFiscalYear(organizationId, fiscalYearId);

  if (!caseConfig.requiresInventoryLedger) {
    notFound();
  }

  const item = await prisma.inventoryItem.findUnique({ where: { id: itemId } });
  if (!item || item.organizationId !== organizationId) {
    notFound();
  }

  const [opening, ledger] = await Promise.all([
    prisma.inventoryOpeningBalance.findUnique({
      where: { fiscalYearId_inventoryItemId: { fiscalYearId, inventoryItemId: itemId } },
    }),
    getInventoryLedger(itemId, fiscalYearId),
  ]);

  return (
    <div className="space-y-6">
      <BackLink href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-vat-tu`} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{item.name}</h1>
          <p className="text-sm text-muted-foreground">Đơn vị tính: {item.unit}</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <a
                href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-vat-tu/${itemId}/xlsx`}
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
                href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-vat-tu/${itemId}/pdf`}
              />
            }
          >
            Tải PDF
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Số dư đầu kỳ</CardTitle>
        </CardHeader>
        <CardContent>
          <OpeningBalanceForm
            organizationId={organizationId}
            fiscalYearId={fiscalYearId}
            inventoryItemId={itemId}
            defaultQuantity={opening?.quantity ?? 0}
            defaultUnitCost={opening?.unitCost ?? 0}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sổ chi tiết</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Số phiếu</TableHead>
                <TableHead>Ngày</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead>Đơn giá</TableHead>
                <TableHead>SL nhập</TableHead>
                <TableHead>Giá trị nhập</TableHead>
                <TableHead>SL xuất</TableHead>
                <TableHead>Giá trị xuất</TableHead>
                <TableHead>Tồn</TableHead>
                <TableHead>In phiếu</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell colSpan={4} className="font-medium">
                  Số dư đầu kỳ
                </TableCell>
                <TableCell />
                <TableCell />
                <TableCell />
                <TableCell />
                <TableCell>{ledger.openingQuantity.toLocaleString("vi-VN")}</TableCell>
                <TableCell />
              </TableRow>
              {ledger.rows.map((row) => (
                <TableRow key={row.voucherId}>
                  <TableCell>{row.voucherNumber}</TableCell>
                  <TableCell>{row.date.toLocaleDateString("vi-VN")}</TableCell>
                  <TableCell>
                    <Badge variant={row.type === "IN" ? "default" : "secondary"}>
                      {row.type === "IN" ? "Nhập" : "Xuất"}
                    </Badge>
                  </TableCell>
                  <TableCell>{row.unitCost.toLocaleString("vi-VN")}</TableCell>
                  <TableCell>{row.quantityIn || ""}</TableCell>
                  <TableCell>{row.valueIn ? row.valueIn.toLocaleString("vi-VN") : ""}</TableCell>
                  <TableCell>{row.quantityOut || ""}</TableCell>
                  <TableCell>
                    {row.valueOut ? row.valueOut.toLocaleString("vi-VN") : ""}
                  </TableCell>
                  <TableCell>{row.balanceQuantity.toLocaleString("vi-VN")}</TableCell>
                  <TableCell className="space-x-2 whitespace-nowrap">
                    <a
                      className="underline"
                      href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-vat-tu/${itemId}/${row.voucherId}/xlsx`}
                    >
                      Excel
                    </a>
                    <a
                      className="underline"
                      href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-vat-tu/${itemId}/${row.voucherId}/pdf`}
                    >
                      PDF
                    </a>
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell colSpan={8} className="font-semibold">
                  Số dư cuối kỳ
                </TableCell>
                <TableCell className="font-semibold">
                  {ledger.closingQuantity.toLocaleString("vi-VN")}
                </TableCell>
                <TableCell />
              </TableRow>
            </TableBody>
          </Table>
          <p className="mt-2 text-sm text-muted-foreground">
            Giá trị tồn cuối kỳ: {ledger.closingValue.toLocaleString("vi-VN")} đ
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Lập phiếu nhập kho (01-VT)</CardTitle>
          </CardHeader>
          <CardContent>
            <CreateInventoryVoucherForm
              organizationId={organizationId}
              fiscalYearId={fiscalYearId}
              inventoryItemId={itemId}
              type={InventoryVoucherType.IN}
              unit={item.unit}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Lập phiếu xuất kho (02-VT)</CardTitle>
          </CardHeader>
          <CardContent>
            <CreateInventoryVoucherForm
              organizationId={organizationId}
              fiscalYearId={fiscalYearId}
              inventoryItemId={itemId}
              type={InventoryVoucherType.OUT}
              unit={item.unit}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
