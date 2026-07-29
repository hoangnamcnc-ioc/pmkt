import { notFound } from "next/navigation";
import { requireFiscalYear } from "@/lib/fiscal-year";
import { prisma } from "@/lib/db";
import { CreateCategoryForm } from "@/components/revenue/create-category-form";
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

export default async function RevenueCategoriesPage({
  params,
}: {
  params: Promise<{ organizationId: string; fiscalYearId: string }>;
}) {
  const { organizationId, fiscalYearId } = await params;
  const { caseConfig } = await requireFiscalYear(organizationId, fiscalYearId);

  if (caseConfig.article === 8) {
    notFound();
  }

  const categories = await prisma.revenueCategory.findMany({
    where: { fiscalYearId },
    orderBy: { sortOrder: "asc" },
  });

  const showVatRate = caseConfig.article === 5 || caseConfig.article === 6;
  const showCitRate = caseConfig.article === 5 || caseConfig.article === 7;

  return (
    <div className="space-y-6">
      <BackLink href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-doanh-thu`} />
      <h1 className="text-2xl font-semibold">Danh mục nhóm hàng hóa/dịch vụ/ngành nghề</h1>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên nhóm</TableHead>
                {showVatRate && <TableHead>% GTGT</TableHead>}
                {showCitRate && <TableHead>% TNDN</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>{c.name}</TableCell>
                  {showVatRate && <TableCell>{c.vatRatePercent ?? "—"}</TableCell>}
                  {showCitRate && <TableCell>{c.citRatePercent ?? "—"}</TableCell>}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Thêm nhóm mới</CardTitle>
        </CardHeader>
        <CardContent>
          <CreateCategoryForm
            organizationId={organizationId}
            fiscalYearId={fiscalYearId}
            showVatRate={showVatRate}
            showCitRate={showCitRate}
          />
        </CardContent>
      </Card>
    </div>
  );
}
