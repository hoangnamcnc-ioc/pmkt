import { notFound } from "next/navigation";
import Link from "next/link";
import { requireFiscalYear } from "@/lib/fiscal-year";
import { prisma } from "@/lib/db";
import { getInventoryLedger } from "@/lib/inventory";
import { CreateInventoryItemForm } from "@/components/inventory/create-inventory-item-form";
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

export default async function InventoryLedgerListPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string }>;
}) {
  const { organizationId, fiscalYearId } = await params;
  const { caseConfig } = await requireFiscalYear(organizationId, fiscalYearId);

  if (!caseConfig.requiresInventoryLedger) {
    notFound();
  }

  const items = await prisma.inventoryItem.findMany({
    where: { organizationId },
    orderBy: { name: "asc" },
  });

  const rows = await Promise.all(
    items.map(async (item) => {
      const ledger = await getInventoryLedger(item.id, fiscalYearId);
      return { item, ledger };
    }),
  );

  return (
    <div className="space-y-6">
      <BackLink href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}`} />
      <h1 className="text-2xl font-semibold">
        Sổ chi tiết vật liệu, dụng cụ, sản phẩm, hàng hóa (S2c-DNSN)
      </h1>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên vật tư/hàng hóa</TableHead>
                <TableHead>Đơn vị tính</TableHead>
                <TableHead>Tồn kho</TableHead>
                <TableHead>Giá trị tồn</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ item, ledger }) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <Link
                      href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-vat-tu/${item.id}`}
                      className="underline"
                    >
                      {item.name}
                    </Link>
                  </TableCell>
                  <TableCell>{item.unit}</TableCell>
                  <TableCell>{ledger.closingQuantity.toLocaleString("vi-VN")}</TableCell>
                  <TableCell>{ledger.closingValue.toLocaleString("vi-VN")} đ</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Thêm vật tư/hàng hóa mới</CardTitle>
        </CardHeader>
        <CardContent>
          <CreateInventoryItemForm
            organizationId={organizationId}
            fiscalYearId={fiscalYearId}
          />
        </CardContent>
      </Card>
    </div>
  );
}
