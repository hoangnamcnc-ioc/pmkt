import { requireFiscalYear } from "@/lib/fiscal-year";
import { prisma } from "@/lib/db";
import { getFixedAssetDepreciation } from "@/lib/fixed-assets";
import { CreateFixedAssetForm } from "@/components/fixed-assets/create-fixed-asset-form";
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

export default async function FixedAssetLedgerPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string }>;
}) {
  const { organizationId, fiscalYearId } = await params;
  await requireFiscalYear(organizationId, fiscalYearId);

  const assets = await prisma.fixedAsset.findMany({
    where: { organizationId },
    orderBy: { putIntoUseDate: "asc" },
  });

  const rows = await Promise.all(
    assets.map(async (asset) => ({
      asset,
      depreciation: await getFixedAssetDepreciation(asset.id, fiscalYearId),
    })),
  );

  return (
    <div className="space-y-6">
      <BackLink href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}`} />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Sổ tài sản cố định (S4b-DNSN)</h1>
        <div className="flex gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <a
                href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-tscd/xlsx`}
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
                href={`/api/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-tscd/pdf`}
              />
            }
          >
            Tải PDF
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên tài sản</TableHead>
                <TableHead>Ngày đưa vào SD</TableHead>
                <TableHead>Nguyên giá</TableHead>
                <TableHead>Tỷ lệ KH/năm</TableHead>
                <TableHead>KH trong năm</TableHead>
                <TableHead>KH lũy kế</TableHead>
                <TableHead>Giá trị còn lại</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ asset, depreciation }) => (
                <TableRow key={asset.id}>
                  <TableCell>{asset.name}</TableCell>
                  <TableCell>{asset.putIntoUseDate.toLocaleDateString("vi-VN")}</TableCell>
                  <TableCell>{asset.originalCost.toLocaleString("vi-VN")}</TableCell>
                  <TableCell>{asset.annualDepreciationRatePercent}%</TableCell>
                  <TableCell>{depreciation.thisYearDepreciation.toLocaleString("vi-VN")}</TableCell>
                  <TableCell>
                    {depreciation.cumulativeDepreciation.toLocaleString("vi-VN")}
                  </TableCell>
                  <TableCell>{depreciation.bookValue.toLocaleString("vi-VN")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Thêm tài sản cố định mới</CardTitle>
        </CardHeader>
        <CardContent>
          <CreateFixedAssetForm organizationId={organizationId} fiscalYearId={fiscalYearId} />
        </CardContent>
      </Card>
    </div>
  );
}
