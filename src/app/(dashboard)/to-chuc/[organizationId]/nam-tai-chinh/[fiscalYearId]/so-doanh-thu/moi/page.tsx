import Link from "next/link";
import { notFound } from "next/navigation";
import { requireFiscalYear } from "@/lib/fiscal-year";
import { prisma } from "@/lib/db";
import { CreateEntryForm } from "@/components/revenue/create-entry-form";
import { Card, CardContent } from "@/components/ui/card";
import { BackLink } from "@/components/ui/back-link";

export default async function CreateRevenueEntryPage({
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

  const backHref = `/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-doanh-thu`;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <BackLink href={backHref} />
      <h1 className="text-2xl font-semibold">Ghi nhận doanh thu</h1>

      {categories.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Chưa có nhóm hàng hóa/dịch vụ nào.{" "}
            <Link
              href={`/to-chuc/${organizationId}/nam-tai-chinh/${fiscalYearId}/so-doanh-thu/danh-muc`}
              className="underline"
            >
              Tạo danh mục trước
            </Link>
            .
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <CreateEntryForm
              organizationId={organizationId}
              fiscalYearId={fiscalYearId}
              categories={categories}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
